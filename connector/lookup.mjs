import { properties } from './properties.mjs';

const parcelQuery = 'https://nhgeodata.unh.edu/hosting/rest/services/Hosted/CAD_ParcelMosaic/FeatureServer/1/query';

function findListing(listingUrl) {
  let url;
  try {
    url = new URL(listingUrl);
  } catch {
    return undefined;
  }
  if (url.protocol !== 'https:' || url.port || url.username || url.password) return undefined;
  const key = url.hostname.replace(/^www\./, '') + url.pathname.toLowerCase().replace(/\/$/, '');
  return properties.find(({ listingPaths }) => listingPaths.includes(key));
}

function normalizeAddress(address) {
  return address.toUpperCase().replace(/[.,]/g, ' ').trim()
    .replace(/\s+/g, ' ')
    .replace(/\bROAD\b/g, 'RD')
    .replace(/\bSQUARE\b/g, 'SQ')
    .replace(/\s+(?:NH|NEW HAMPSHIRE)(?:\s+\d{5}(?:-\d{4})?)?$/, '');
}

export async function lookupProperty({ listingUrl, address }, fetchState) {
  const listingProperty = listingUrl && findListing(listingUrl);
  const addressProperty = address && properties.find(
    ({ town, stateStreetAddress }) => normalizeAddress(address) === `${stateStreetAddress} ${town.toUpperCase()}`,
  );
  if (listingProperty && address && listingProperty !== addressProperty) {
    return { status: 'conflicting_input', message: 'The listing and address differ. Confirm which property to look up.' };
  }
  const property = listingProperty || addressProperty;
  if (!property) {
    return address
      ? { status: 'outside_pilot', message: 'This pilot covers 62 Lyme Road in Hanover and 99 Union Square in Milford.' }
      : { status: 'needs_address', message: 'Enter the street address and town if the listing link is unavailable or unsupported.' };
  }

  const evidence = {
    address: property.address,
    records: property.records,
    municipality: property.municipality,
    openQuestions: property.openQuestions,
  };
  const query = new URL(parcelQuery);
  query.search = new URLSearchParams({
    where: `town = '${property.town}' AND streetaddress = '${property.stateStreetAddress}'`,
    outFields: 'town,streetaddress,pid,displayid,nh_gis_id',
    returnGeometry: 'true',
    returnCentroid: 'true',
    outSR: '4326',
    f: 'json',
  }).toString();

  try {
    const response = await fetchState(query, { redirect: 'error', signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error('Parcel request failed');
    const data = await response.json();
    if (data.error || !Array.isArray(data.features)) throw new Error('Invalid parcel response');
    if (data.features.length > 1 || data.exceededTransferLimit) return { status: 'ambiguous', ...evidence };
    if (data.features.length === 0) return { status: 'no_parcel_match', ...evidence };

    const { attributes, centroid } = data.features[0];
    if (attributes?.town !== property.town || attributes.streetaddress !== property.stateStreetAddress
        || !attributes.nh_gis_id || !attributes.pid) {
      return { status: 'no_parcel_match', ...evidence };
    }

    // The live lookup date can differ from the assessment or source data year.
    const parcel = {
      stateParcelId: attributes.nh_gis_id,
      localParcelId: attributes.pid,
      displayId: attributes.displayid,
      checkedOn: new Date().toISOString().slice(0, 10),
      sourceUrl: query.href,
    };
    if (Number.isFinite(centroid?.x) && Number.isFinite(centroid?.y)) {
      parcel.mapUrl = `https://www.openstreetmap.org/?mlat=${centroid.y}&mlon=${centroid.x}#map=19/${centroid.y}/${centroid.x}`;
    }
    return { status: 'matched', ...evidence, parcel };
  } catch {
    return { status: 'source_unavailable', ...evidence };
  }
}
