import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { createPropertyLookupServer } from '../connector/server.mjs';

const hanover = 'https://lmcre.com/listings/62-lyme-road-hanover-nh-for-sale/';
const crexi = 'https://www.crexi.com/properties/1923722/new-hampshire-99-union-square';
const loopnet = 'https://www.loopnet.com/Listing/99-Union-Sq-Milford-NH/35788349/';

const parcels = {
  '62 LYME RD': { town: 'Hanover', pid: '46-006-01', displayid: '46-6-1', nh_gis_id: '054096-46-006-01' },
  '99 UNION SQ': { town: 'Milford', pid: '025-026-000-000', displayid: '25-26', nh_gis_id: '064142-025-026-000-000' },
};

async function stateResponse(url) {
  assert.equal(url.hostname, 'nhgeodata.unh.edu');
  const where = url.searchParams.get('where');
  const address = Object.keys(parcels).find((candidate) => where.endsWith(`streetaddress = '${candidate}'`));
  assert.ok(address, where);
  const parcel = parcels[address];
  assert.ok(where.includes(`town = '${parcel.town}'`), where);
  return Response.json({
    features: [{ attributes: { ...parcel, streetaddress: address }, centroid: { x: -72.27, y: 43.72 } }],
  });
}

async function connect(t, fetchState = stateResponse) {
  const server = createPropertyLookupServer({ fetchState });
  t.after(() => new Promise((resolve) => server.close(resolve)));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const client = new Client({ name: 'property-lookup-test', version: '1.0.0' });
  await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${server.address().port}/mcp`)));
  t.after(() => client.close());
  return {
    client,
    async lookup(arguments_) {
      const result = await client.callTool({ name: 'lookup_nh_property', arguments: arguments_ });
      assert.equal(result.isError, undefined, JSON.stringify(result));
      assert.deepEqual(result.structuredContent, JSON.parse(result.content[0].text));
      return result.structuredContent;
    },
  };
}

test('looks up Hanover from its listing and preserves the different town and state parcel identifiers', async (t) => {
  const { client, lookup } = await connect(t);
  const { tools } = await client.listTools();
  assert.equal(tools[0].annotations.readOnlyHint, true);
  const result = await lookup({ listingUrl: hanover });
  assert.equal(result.status, 'matched');
  assert.equal(result.parcel.stateParcelId, '054096-46-006-01');
  assert.equal(result.parcel.localParcelId, '46-006-01');
  assert.match(result.parcel.mapUrl, /43\.72.*-72\.27/);
  assert.equal(result.records.find(({ kind }) => kind === 'town_hearing').fields.mapLot, '46 / 6');
  assert.match(result.openQuestions.join(' '), /whether the restaurant can reopen/i);
});

test('matches both Milford URLs and the abbreviated address to Union Square', async (t) => {
  const { lookup } = await connect(t);
  for (const input of [
    { listingUrl: crexi },
    { listingUrl: `${loopnet}?utm_source=example` },
    { address: '99 union sq., Milford, NH 03055' },
  ]) {
    const result = await lookup(input);
    assert.equal(result.status, 'matched');
    assert.equal(result.parcel.localParcelId, '025-026-000-000');
    assert.deepEqual(result.records.filter(({ kind }) => kind.startsWith('listing')).map(
      ({ fields }) => fields.buildingSquareFeet,
    ), [3226, 2593]);
    assert.match(result.openQuestions.join(' '), /current availability/i);
  }
});

test('requests an address for an unfamiliar link without issuing a network request', async (t) => {
  const { lookup } = await connect(t, () => assert.fail('Unknown input must not reach the state service'));
  const result = await lookup({ listingUrl: 'https://example.com/listing/123' });
  assert.equal(result.status, 'needs_address');
  assert.match(result.message, /address and town/i);
  assert.equal((await lookup({ address: '99 Union Street, Milford, NH' })).status, 'outside_pilot');
});

test('keeps source evidence available during a state outage without claiming a parcel match', async (t) => {
  const { lookup } = await connect(t, () => Response.json({ error: { code: 500 } }));
  const result = await lookup({ listingUrl: hanover });
  assert.equal(result.status, 'source_unavailable');
  assert.equal(result.parcel, undefined);
  assert.equal(result.records[0].fields.askingPriceUsd, 1200000);
});

test('does not choose a parcel when the upstream response contains several matches', async (t) => {
  const { lookup } = await connect(t, () => Response.json({ features: [{}, {}] }));
  const result = await lookup({ listingUrl: hanover });
  assert.equal(result.status, 'ambiguous');
  assert.equal(result.parcel, undefined);
});
