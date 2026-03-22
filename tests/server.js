const fs = require("fs");
const path = require("path");
const http = require("http");

const PORT = 4173;
const FIXTURE_DIR = path.join(__dirname, "fixtures");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png"
};

http
  .createServer((request, response) => {
    const requestPath = request.url === "/" ? "/x-post.html" : request.url;
    const filePath = path.join(FIXTURE_DIR, requestPath.replace(/^\//, ""));

    if (!filePath.startsWith(FIXTURE_DIR)) {
      response.writeHead(403);
      response.end("Forbidden");
      return;
    }

    fs.readFile(filePath, (error, content) => {
      if (error) {
        response.writeHead(404);
        response.end("Not found");
        return;
      }

      response.writeHead(200, {
        "Content-Type": MIME_TYPES[path.extname(filePath)] || "application/octet-stream"
      });
      response.end(content);
    });
  })
  .listen(PORT, "127.0.0.1");
