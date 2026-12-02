import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import { lookupProperty } from './lookup.mjs';

export function createPropertyLookupServer({ fetchState = fetch } = {}) {
  return createServer(async (request, response) => {
    if (request.url !== '/mcp') {
      response.writeHead(404).end();
      return;
    }
    // MCP hosts call this endpoint server-to-server. Reject browser-origin requests.
    if (request.headers.origin) {
      response.writeHead(403).end();
      return;
    }
    if (request.method !== 'POST') {
      response.writeHead(405, { Allow: 'POST' }).end();
      return;
    }

    const server = new McpServer({ name: 'community-buyout-property-lookup', version: '0.1.0' });
    server.registerTool('lookup_nh_property', {
      title: 'Look up a New Hampshire property',
      description: 'Find parcel evidence and public record links for 62 Lyme Road in Hanover or 99 Union Square in Milford. Supply a supported listing URL or a street address and town.',
      inputSchema: {
        listingUrl: z.string().trim().min(1).max(2048).optional(),
        address: z.string().trim().min(1).max(200).optional(),
      },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    }, async (input) => {
      const result = await lookupProperty(input, fetchState);
      return { content: [{ type: 'text', text: JSON.stringify(result) }], structuredContent: result };
    });

    const transport = new StreamableHTTPServerTransport({ enableJsonResponse: true });
    response.once('close', () => { void server.close(); });
    try {
      await server.connect(transport);
      await transport.handleRequest(request, response);
    } catch {
      if (!response.headersSent) response.writeHead(500);
      response.end();
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 3000);
  const host = process.env.HOST ?? '127.0.0.1';
  const server = createPropertyLookupServer();
  server.listen(port, host, () => {
    console.log(`Community Buyout property lookup listening on port ${server.address().port} at /mcp`);
  });
}
