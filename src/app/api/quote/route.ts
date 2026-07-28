import { NextRequest, NextResponse } from "next/server";
import { createQuoteRequest } from "@/lib/supabase";
import { 
  checkRateLimit, 
  sanitizePayload, 
  validateEmail, 
  validatePhone 
} from "@/lib/security";

export async function POST(request: NextRequest) {
  try {
    // 1. IP Rate Limiting (Max 5 quote submissions per minute per IP)
    const ip = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "127.0.0.1";
    const rateCheck = checkRateLimit(`quote_${ip}`, 5, 60000);

    if (!rateCheck.success) {
      return NextResponse.json(
        { error: "Too many request quote attempts. Please wait 60 seconds." },
        { 
          status: 429, 
          headers: { "Retry-After": Math.ceil(rateCheck.resetMs / 1000).toString() } 
        }
      );
    }

    // 2. Parse & Sanitize Request Payload
    const body = await request.json();
    const cleanBody = sanitizePayload(body);

    const { 
      full_name, 
      company_name, 
      email, 
      phone, 
      project_type, 
      project_description, 
      budget, 
      preferred_timeline, 
      additional_notes,
      file_attachment_url,
      auth0_user_id 
    } = cleanBody;

    console.log("Processing quote submission payload:", { email, project_type, full_name, auth0_user_id });

    // 3. Server-Side Validation
    if (!full_name || full_name.length < 2) {
      return NextResponse.json({ error: "Full Name is required (minimum 2 characters)." }, { status: 400 });
    }

    if (!email || !validateEmail(email)) {
      return NextResponse.json({ error: "Valid email address is required." }, { status: 400 });
    }

    if (!phone || !validatePhone(phone)) {
      return NextResponse.json({ error: "Valid phone number is required." }, { status: 400 });
    }

    if (!project_description || project_description.length < 5) {
      return NextResponse.json({ error: "Project description must be at least 5 characters." }, { status: 400 });
    }

    // 4. Save to Database via Supabase Server Client
    const created = await createQuoteRequest({
      full_name,
      company_name: company_name || undefined,
      email,
      phone,
      project_type: project_type || "Power Backup Systems",
      project_description,
      budget: budget || undefined,
      preferred_timeline: preferred_timeline || "1-2 Weeks",
      additional_notes: additional_notes || undefined,
      file_attachment_url: file_attachment_url || undefined,
      auth0_user_id: auth0_user_id || undefined,
      status: "pending"
    });

    if (!created) {
      console.error("Supabase insert returned null record for payload:", cleanBody);
      return NextResponse.json({ error: "Failed to persist order to database." }, { status: 500 });
    }

    console.log("Quote successfully inserted into Supabase:", created.order_number);

    return NextResponse.json(
      { message: "Quote request submitted successfully.", quote: created },
      { status: 200 }
    );

  } catch (err: any) {
    console.error("Quote API Error:", err);
    return NextResponse.json(
      { error: err.message || "Internal Server Error processing quote request." },
      { status: 500 }
    );
  }
}
