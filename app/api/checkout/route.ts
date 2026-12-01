import {NextResponse} from "next/server";
import Stripe from "stripe";
export async function POST(request:Request){
 const secret=process.env.STRIPE_SECRET_KEY; const price=process.env.STRIPE_BUSINESS_CLAIM_PRICE_ID; const site=process.env.NEXT_PUBLIC_SITE_URL;
 if(!secret||!price||!site)return NextResponse.json({error:"Stripe is not configured. Add test-mode keys and a claim price in .env.local."},{status:503});
 try{const stripe=new Stripe(secret);const body=await request.json();const companyId=String(body.companyId||"").slice(0,100);const email=String(body.email||"").slice(0,200);
 if(!companyId||!email)return NextResponse.json({error:"Company and business email are required."},{status:400});
 const session=await stripe.checkout.sessions.create({mode:"payment",line_items:[{price,quantity:1}],customer_email:email,success_url:`${site}/business?payment=pending`,cancel_url:`${site}/business?payment=cancelled`,metadata:{company_id:companyId,claim_type:"business_profile"}});
 return NextResponse.json({url:session.url});
 }catch{return NextResponse.json({error:"Unable to create checkout session."},{status:500});}
}