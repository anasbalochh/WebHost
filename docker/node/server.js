const http = require('http');
const port = 3000;
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html' });
  res.end('<h1>Hello from MiniHost — Node.js template</h1><p>Replace this file (/app/server.js) with your app.</p>');
}).listen(port, () => console.log('listening on', port));
