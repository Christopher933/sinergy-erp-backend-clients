require('dotenv').config({quiet:true});
const mysql=require('mysql2/promise');
(async()=>{const c=await mysql.createConnection({host:process.env.DB_HOST,port:+process.env.DB_PORT,user:process.env.DB_USER,password:process.env.DB_PASS,database:process.env.DB_NAME,connectTimeout:20000,dateStrings:true});
try{const q=async(s,p)=>(await c.query(s,p))[0];
console.log(await q("SELECT id,email,tenant_id,pos_user_code,pos_user_type,is_pos_user,billing_branch_id FROM users WHERE pos_user_code=4646 OR email='armando.herrera@gmail.com'"));
console.log(await q("SELECT folio,seller_user_id,created_at FROM inv_s_sales_orders WHERE tenant_id='172792a7-9d86-4b8c-9014-ad6b92b30359' ORDER BY created_at DESC LIMIT 3"));
}finally{await c.end();}})().catch(e=>{console.error(e.message);process.exit(1)});
