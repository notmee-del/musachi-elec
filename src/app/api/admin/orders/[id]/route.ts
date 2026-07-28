import { NextRequest, NextResponse } from "next/server";
import { auth0 } from "@/lib/auth0";
import { updateOrderStatus, deleteOrder, isAdminEmail } from "@/lib/supabase";
import { sanitizeInput } from "@/lib/security";
import type { OrderStatus } from "@/types/database";

async function verifyAdmin(request: NextRequest) {
  try {
    const session = await auth0.getSession(request);
    if (session && session.user && isAdminEmail(session.user.email)) {
      return { authorized: true, user: session.user };
    }
  } catch (err) {
    console.warn("Admin API verification warning:", err);
  }
  return { authorized: false, user: null };
}

// PATCH /api/admin/orders/[id] - Update order status or assigned technician
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAdmin(request);
  if (!auth.authorized) {
    return NextResponse.json({ error: "Forbidden: Administrator authorization required." }, { status: 403 });
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const status = sanitizeInput(body.status || "") as OrderStatus;
    const assignedTo = body.assignedTo ? sanitizeInput(body.assignedTo) : undefined;

    if (!id || !status) {
      return NextResponse.json({ error: "Invalid parameters. status is required." }, { status: 400 });
    }

    const updated = await updateOrderStatus(
      id,
      status,
      auth.user?.email || "hmwagwi47@gmail.com",
      assignedTo
    );

    if (updated) {
      return NextResponse.json({ message: `Order status updated to ${status}`, order: updated }, { status: 200 });
    }

    return NextResponse.json({ error: "Failed to update order status." }, { status: 500 });
  } catch (err) {
    return NextResponse.json({ error: "Server error during order status update." }, { status: 500 });
  }
}

// DELETE /api/admin/orders/[id] - Delete an order
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAdmin(request);
  if (!auth.authorized) {
    return NextResponse.json({ error: "Forbidden: Administrator authorization required." }, { status: 403 });
  }

  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: "Order ID is required." }, { status: 400 });
    }

    const success = await deleteOrder(id, auth.user?.email || "hmwagwi47@gmail.com");
    if (success) {
      return NextResponse.json({ message: `Order ${id} successfully deleted.` }, { status: 200 });
    }
    return NextResponse.json({ error: "Failed to delete order." }, { status: 500 });
  } catch (err) {
    return NextResponse.json({ error: "Server error during order deletion." }, { status: 500 });
  }
}
