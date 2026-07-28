import { NextRequest, NextResponse } from "next/server";
import { auth0 } from "@/lib/auth0";
import { getOrders, updateOrderStatus, isAdminEmail } from "@/lib/supabase";
import { sanitizeInput } from "@/lib/security";

// Helper to verify administrator email
async function verifyAdminAuth(request: NextRequest) {
  try {
    const session = await auth0.getSession(request);
    if (session && session.user && isAdminEmail(session.user.email)) {
      return { authorized: true, user: session.user };
    }
  } catch (err) {
    console.warn("API Auth0 verification warning:", err);
  }
  return { authorized: false, user: null };
}

// GET /api/admin/orders - Fetch all customer orders (Admin Only)
export async function GET(request: NextRequest) {
  const auth = await verifyAdminAuth(request);
  
  if (!auth.authorized) {
    return NextResponse.json(
      { error: "Forbidden: Administrator authorization required." },
      { status: 403 }
    );
  }

  try {
    const orders = await getOrders();
    return NextResponse.json({ orders }, { status: 200 });
  } catch (err) {
    return NextResponse.json({ error: "Failed to fetch orders." }, { status: 500 });
  }
}

// PATCH /api/admin/orders - Accept or Reject an order (Admin Only)
export async function PATCH(request: NextRequest) {
  const auth = await verifyAdminAuth(request);

  if (!auth.authorized) {
    return NextResponse.json(
      { error: "Forbidden: Administrator authorization required." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const orderId = sanitizeInput(body.orderId || "");
    const status = sanitizeInput(body.status || "");

    const normalizedStatus = status.toLowerCase() as any;

    if (!orderId || !normalizedStatus) {
      return NextResponse.json(
        { error: "Invalid parameters. orderId and status are required." },
        { status: 400 }
      );
    }

    const updated = await updateOrderStatus(orderId, normalizedStatus, auth.user?.email || "hmwagwi47@gmail.com");

    return NextResponse.json(
      { message: `Order status updated to ${status}.`, order: updated },
      { status: 200 }
    );

  } catch (err) {
    return NextResponse.json({ error: "Failed to update order status." }, { status: 500 });
  }
}
