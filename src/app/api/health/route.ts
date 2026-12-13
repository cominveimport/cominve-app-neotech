import {NextResponse} from "next/server";
export async function GET(){const configured=Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);return NextResponse.json({service:"neotech-api",status:"ok",databaseConfigured:configured},{headers:{"Cache-Control":"no-store"}});}
