JR FASHION — WEBSITE PROJECT

এই প্রজেক্টে আছে:
- Home, product listing, category filter ও search
- Product details page
- Shopping bag / cart
- Checkout এবং WhatsApp order link
- Owner login-সহ private admin panel
- Product add, edit, delete, price, stock, image upload
- Customer order list ও order status update
- White background, black text, mobile responsive layout

চালানোর নিয়ম:
1. Node.js 18 বা নতুন সংস্করণ লাগবে।
2. ZIP extract করুন।
3. .env.example কপি করে .env নামে রাখুন।
4. .env-এ ADMIN_PASSWORD এবং SESSION_SECRET নিজে শক্তিশালী মান দিয়ে বদলান।
5. WHATSAPP_NUMBER-এ দেশের কোডসহ নিজের নম্বর দিন (যেমন 8801XXXXXXXXX)।
6. Terminal-এ প্রজেক্ট ফোল্ডারে গিয়ে চালান:
   npm install
   npm start
7. Browser-এ http://localhost:3000 খুলুন।
8. Admin: http://localhost:3000/admin.html
   Username: .env-এর ADMIN_USERNAME (ডিফল্ট owner)
   Password: .env-এর ADMIN_PASSWORD

গুরুত্বপূর্ণ:
- .env ফাইল কাউকে পাঠাবেন না এবং GitHub-এ আপলোড করবেন না।
- প্রথমবার চালানোর আগে অবশ্যই ADMIN_PASSWORD ও SESSION_SECRET পরিবর্তন করুন।
- লাইভ করার সময় HTTPS, durable database এবং persistent image storage-সহ Node.js hosting লাগবে।
- SQLite ও আপলোড করা ছবি ephemeral server-এ রাখলে restart/deploy-এ হারিয়ে যেতে পারে।
- WhatsApp লিংক মেসেজ তৈরি করে; কাস্টমারকে নিজে Send চাপতে হবে। সাধারণ wa.me link দিয়ে ছবি সরাসরি attach করা যায় না; শুধু image URL লেখা যায়।
- এই starter-এ online payment gateway বা courier integration নেই।
- Seed products-এর ছবি demo/placeholder; নিজের আসল পণ্যের ছবি Admin Panel থেকে যোগ করুন।
