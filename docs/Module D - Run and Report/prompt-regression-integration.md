Run `lib/mcp/generate_mcp_regression.js` directly for MCP client integration to generate regression tests, analysis, and configurations programmatically. Follow these steps:

1. **Start the MCP Server**  
   Ensure the server is running:  
   ```bash
   node cli.js --port 3001
   ```

2. **Read the Prompt Content**  
   Load the prompt into a variable or string in your client code:  
   ```javascript
   import fs from 'fs';
   const prompt = fs.readFileSync('lib/mcp/generate_mcp_regression.js', 'utf8');
   ```

3. **Connect to MCP Server via Client**  
   Use the MCP SDK to connect and call tools:  
   ```javascript
   import { Client } from '@modelcontextprotocol/sdk/client/index.js';
   import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

   const client = new Client({
     name: 'regression-generator-client',
     version: '1.0.0',
   });

   const transport = new StdioClientTransport({
     command: 'node',
     args: ['lib/mcp/generate_mcp_regression.js', '--base-url', 'http://localhost:3000/', '--url', 'http://localhost:3001/mcp'],
   });

   await client.connect(transport);

   // The script will handle tool calls internally
   console.log('Regression generation completed');
   ```

4. **Alternative: Use HTTP Transport**  
   If using HTTP:  
   ```javascript
   import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

   const transport = new StreamableHTTPClientTransport({
     baseUrl: 'http://localhost:3001/mcp',
   });

   await client.connect(transport);
   // Run the script via HTTP calls
   ```

5. **Execute Generated Tests**  
   After generation, run the tests:  
   ```bash
   npx playwright test tests/generated-*.js
   ```

6. **For VS Code Copilot Agent Mode**  
   Open `lib/mcp/generate_mcp_regression.js` in VS Code.  
   Switch to Copilot Agent Mode.  
   Ask: "Run regression generation for http://localhost:3000/ using MCP tools."  
   The agent will interact with the server to produce the output.

This direct integration allows programmatic use of the regression script for automated test generation workflows. If you need a complete script example, let me know.