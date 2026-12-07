/money-quality Is this ready to ship? app.get('/user', (req,res) => db.query("SELECT * FROM users WHERE id = " + req.query.id).then(r => res.json(r)))
