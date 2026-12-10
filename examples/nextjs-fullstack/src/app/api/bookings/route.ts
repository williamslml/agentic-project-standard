import { createBooking, listBookings } from '@/features/bookings/service';

export async function GET() {
  return Response.json(await listBookings());
}

export async function POST(request: Request) {
  const { guest, date } = await request.json();
  if (!guest || !date) return Response.json({ error: 'guest y date son obligatorios' }, { status: 400 });
  return Response.json(await createBooking(guest, new Date(date)), { status: 201 });
}
