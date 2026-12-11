// Capture-only SMTP for the isolated suite. It never relays email.
const net = require('node:net');
const http = require('node:http');
const messages = [];
net.createServer(socket => {
  let buffer = '', data = null, recipient = '';
  socket.write('220 baborace-test SMTP\r\n');
  socket.on('error', () => {});
  socket.on('data', chunk => {
    buffer += chunk.toString();
    if (buffer.length > 131072) return socket.destroy();
    while (buffer.includes('\n')) {
      const index = buffer.indexOf('\n');
      const line = buffer.slice(0, index).replace(/\r$/, '');
      buffer = buffer.slice(index + 1);
      if (data !== null) {
        if (line === '.') {
          messages.push({ recipient, body: data.join('\r\n') });
          if (messages.length > 100) messages.shift();
          data = null;
          socket.write('250 captured\r\n');
        } else data.push(line.replace(/^\.\./, '.'));
      } else if (/^(EHLO|HELO)/i.test(line)) socket.write('250 baborace-test\r\n');
      else if (/^RCPT TO:/i.test(line)) { recipient = line.slice(8).trim(); socket.write('250 ok\r\n'); }
      else if (/^DATA$/i.test(line)) { data = []; socket.write('354 end with dot\r\n'); }
      else if (/^QUIT$/i.test(line)) socket.end('221 bye\r\n');
      else socket.write('250 ok\r\n');
    }
  });
}).listen(1025, '0.0.0.0');
http.createServer((request, response) => {
  if (request.url !== '/messages') return response.writeHead(404).end();
  if (request.method === 'DELETE') messages.length = 0;
  response.writeHead(200, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(messages));
}).listen(8025, '0.0.0.0');
