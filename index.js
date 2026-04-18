const { log } = require('console');
const http = require('http');
const path = require('path');
const { json } = require('stream/consumers');
const fs = require('fs').promises;

const PORT = 3000;
const DB = path.join(__dirname, 'DB', 'DB.json');

const server = http.createServer(async (req, res) => {
    const data = req.url.match(/^\/people\/([0-9]+)$/);
    const users = JSON.parse(await fs.readFile(DB, 'utf-8')).people;

    if (req.url === '/' && req.method === 'GET') {
        const genHtml = await fs.readFile(path.join(__dirname, 'Pages', 'index.html'), 'utf-8')
        res.writeHead(200, { 'content-type' : 'text/html' })
        res.end(genHtml);
    }
    else if (req.url === '/people' && req.method === 'GET') {
        res.writeHead(200, { "content-type" : "application/json" })
        res.write(JSON.stringify(users))
        res.end();
    }
    else if (data && req.method === 'GET') {
        const user = users.find(person => person.id === Number(data[1]));
        if (user) {
            res.writeHead(200, { "content-type" : "application/json" })
            res.write(JSON.stringify(user));
        }
        else if (!user) {
            res.writeHead(404, { "content-type" : "text/html" })
            res.write("id not found");   
        }
        res.end();
    }
    else if (req.url.startsWith('/people?') && req.method === 'GET') {
        const url = new URL(req.url, `http://${req.headers.host}`);
        const name = url.searchParams.get('name');
        const sort = url.searchParams.get('sort');

        let result = [...users];

        if (name) {
            result = result.filter(person =>
                (person.name || '').toLowerCase().includes(name.toLowerCase())
            );
        }

        if (sort === 'age') {
            result.sort((a, b) => a.age - b.age);
        }

        res.writeHead(200, { "content-type": "application/json" });
        return res.end(JSON.stringify(result));
    }
    else if (req.url === '/people' && req.method === 'POST') {
        let body = '';

        req.on('data', chunk => {
            body += chunk.toString();
        });

        req.on('end', async () => {
            const data = JSON.parse(await fs.readFile(DB, 'utf-8'));
            const Users = data.people || [];

            const newPerson = {
                id: Date.now(),
                ...JSON.parse(body)
            };

            Users.push(newPerson);

            await fs.writeFile(DB, JSON.stringify({ people: Users }, null, 2));

            res.writeHead(201, { "content-type": "application/json" });
            res.end(JSON.stringify(newPerson));
        });
    }
    else if (data && req.method === 'DELETE') {
        const id = Number(data[1]);

        const db = JSON.parse(await fs.readFile(DB, 'utf-8'));
        const users = db.people;

        const filtered = users.filter(u => u.id !== id);

        await fs.writeFile(DB, JSON.stringify({ people: filtered }, null, 2));

        res.writeHead(200);
        res.end(JSON.stringify({ message: "deleted" }));
    }
    else {
    const htmlData = await fs.readFile(path.join(__dirname, "Pages", "404.html"),"utf-8");
    res.writeHead(404, { "content-type": "text/html" });
    res.end(htmlData);
  }
})

server.listen(PORT, (err) => {
    err ? console.log('Server error:', err) : console.log(`Server running succesfully, in port: ${PORT}`);
})