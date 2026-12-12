import { NextRequest,NextResponse } from "next/server";
import { z } from "zod";
import { createFilmPlan } from "@/lib/gemini";
const schema=z.object({prompt:z.string().trim().min(10).max(6000),genre:z.string().default("Adventure"),style:z.string().default("Cinematic realism"),language:z.string().default("English"),shotCount:z.number().int().min(3).max(24).default(8)});
export async function POST(req:NextRequest){try{const input=schema.parse(await req.json());const plan=await createFilmPlan(input);return NextResponse.json({success:true,plan});}catch(error){const message=error instanceof Error?error.message:"Unexpected error.";const status=message.includes("not configured")?503:message.includes("Gemini API error")?502:400;return NextResponse.json({success:false,error:message},{status});}}