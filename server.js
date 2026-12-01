require("dotenv").config();
const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const bcrypt = require("bcryptjs");
const Database = require("better-sqlite3");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();
const db = new Database("store.db");
const PORT = process.env.PORT || 3000;
const uploadDir = path.join(__dirname, "public", "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

db.exec(`
CREATE TABLE IF NOT EXISTS products (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 name TEXT NOT NULL, category TEXT NOT NULL, price REAL NOT NULL,
 old_price REAL DEFAULT 0, description TEXT DEFAULT '',
 image TEXT DEFAULT '', sizes TEXT DEFAULT 'S,M,L,XL',
 stock INTEGER DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS orders (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 customer_name TEXT NOT NULL, phone TEXT NOT NULL, address TEXT NOT NULL,
 items TEXT NOT NULL, total REAL NOT NULL, status TEXT DEFAULT 'Pending',
 created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS admins (
 id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL, password TEXT NOT NULL
);
`);

const count = db.prepare("SELECT COUNT(*) n FROM products").get().n;
if (!count) {
 const seed = [
  ["Classic Black Punjabi","Punjabi",1450,1750,"Elegant black Punjabi for festive and casual occasions.","https://images.unsplash.com/photo-1597983073493-88cd35cf93b0?w=800","M,L,XL,XXL",12],
  ["White Casual Shirt","Shirts",950,1150,"Comfortable everyday casual shirt.","https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800","S,M,L,XL",18],
  ["Essential Black T-Shirt","T-Shirts",550,650,"Soft everyday T-shirt.","https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800","S,M,L,XL",25],
  ["Blue Denim Jeans","Jeans",1350,1550,"Classic fit denim jeans.","https://images.unsplash.com/photo-1542272604-787c3835535d?w=800","28,30,32,34,36",10],
  ["White Sneakers","Shoes",1950,2250,"Minimal sneakers for everyday wear.","https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800","39,40,41,42,43",8],
  ["Kids Casual Set","Kids",850,0,"Comfortable kids clothing set.","https://images.unsplash.com/photo-1519238263530-99-?w=800","2Y,4Y,6Y,8Y",9]
 ];
 const ins = db.prepare("INSERT INTO products(name,category,price,old_price,description,image,sizes,stock) VALUES(?,?,?,?,?,?,?,?)");
 for (const p of seed) ins.run(...p);
}
if (!db.prepare("SELECT id FROM admins WHERE username=?").get(process.env.ADMIN_USERNAME || "owner")) {
 const username = process.env.ADMIN_USERNAME || "owner";
 const password = process.env.ADMIN_PASSWORD || "CHANGE_THIS_PASSWORD_NOW";
 db.prepare("INSERT INTO admins(username,password) VALUES(?,?)").run(username, bcrypt.hashSync(password, 12));
}

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(session({
 secret: process.env.SESSION_SECRET || "replace-this-secret-before-deploying",
 resave: false, saveUninitialized: false,
 cookie: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 8*60*60*1000 }
}));
app.use(express.static(path.join(__dirname, "public")));

const storage = multer.diskStorage({
 destination: (_, __, cb) => cb(null, uploadDir),
 filename: (_, file, cb) => cb(null, Date.now() + path.extname(file.originalname).toLowerCase())
});
const upload = multer({ storage, limits: { fileSize: 5*1024*1024 }, fileFilter: (_, file, cb) => {
 const ok = ["image/jpeg","image/png","image/webp"].includes(file.mimetype);
 cb(ok ? null : new Error("Only JPG, PNG or WEBP images are allowed"), ok);
}});
const ownerOnly = (req,res,next) => req.session.admin ? next() : res.status(401).json({error:"Please log in as store owner."});

app.get("/api/config", (_,res) => res.json({ whatsapp: process.env.WHATSAPP_NUMBER || "" }));
app.get("/api/products", (req,res) => {
 const { category, q } = req.query;
 let sql = "SELECT * FROM products WHERE 1=1", args=[];
 if (category && category !== "All") { sql += " AND category=?"; args.push(category); }
 if (q) { sql += " AND (name LIKE ? OR description LIKE ?)"; args.push("%"+q+"%","%"+q+"%"); }
 sql += " ORDER BY id DESC";
 res.json(db.prepare(sql).all(...args));
});
app.get("/api/products/:id", (req,res) => {
 const p = db.prepare("SELECT * FROM products WHERE id=?").get(req.params.id);
 p ? res.json(p) : res.status(404).json({error:"Product not found"});
});
app.post("/api/admin/login", (req,res) => {
 const row = db.prepare("SELECT * FROM admins WHERE username=?").get(req.body.username || "");
 if (!row || !bcrypt.compareSync(req.body.password || "", row.password)) return res.status(401).json({error:"Username or password is incorrect."});
 req.session.admin = row.username; res.json({ok:true});
});
app.post("/api/admin/logout", ownerOnly, (req,res) => req.session.destroy(() => res.json({ok:true})));
app.get("/api/admin/me", (req,res) => res.json({loggedIn:!!req.session.admin, username:req.session.admin || null}));
app.get("/api/admin/orders", ownerOnly, (req,res) => res.json(db.prepare("SELECT * FROM orders ORDER BY id DESC").all()));
app.patch("/api/admin/orders/:id", ownerOnly, (req,res) => {
 db.prepare("UPDATE orders SET status=? WHERE id=?").run(String(req.body.status || "Pending"), req.params.id); res.json({ok:true});
});
app.post("/api/admin/products", ownerOnly, upload.single("imageFile"), (req,res) => {
 const b=req.body, image=req.file ? "/uploads/"+req.file.filename : (b.image || "");
 const info=db.prepare("INSERT INTO products(name,category,price,old_price,description,image,sizes,stock) VALUES(?,?,?,?,?,?,?,?)")
 .run(b.name,b.category,Number(b.price),Number(b.old_price||0),b.description||"",image,b.sizes||"S,M,L,XL",Number(b.stock||0));
 res.json({id:info.lastInsertRowid});
});
app.put("/api/admin/products/:id", ownerOnly, upload.single("imageFile"), (req,res) => {
 const b=req.body, old=db.prepare("SELECT * FROM products WHERE id=?").get(req.params.id);
 if(!old) return res.status(404).json({error:"Product not found"});
 const image=req.file ? "/uploads/"+req.file.filename : (b.image || old.image);
 db.prepare("UPDATE products SET name=?,category=?,price=?,old_price=?,description=?,image=?,sizes=?,stock=? WHERE id=?")
 .run(b.name,b.category,Number(b.price),Number(b.old_price||0),b.description||"",image,b.sizes||"S,M,L,XL",Number(b.stock||0),req.params.id);
 res.json({ok:true});
});
app.delete("/api/admin/products/:id", ownerOnly, (req,res) => { db.prepare("DELETE FROM products WHERE id=?").run(req.params.id); res.json({ok:true}); });
app.post("/api/orders", (req,res) => {
 const {name,phone,address,items,total}=req.body;
 if(!name || !phone || !address || !Array.isArray(items) || !items.length) return res.status(400).json({error:"Please complete all order details."});
 const info=db.prepare("INSERT INTO orders(customer_name,phone,address,items,total) VALUES(?,?,?,?,?)")
 .run(name,phone,address,JSON.stringify(items),Number(total||0));
 res.json({ok:true,orderId:info.lastInsertRowid});
});
app.get("*", (_,res) => res.sendFile(path.join(__dirname,"public","index.html")));
app.listen(PORT, () => console.log(`JR FASHION running on http://localhost:${PORT}`));
