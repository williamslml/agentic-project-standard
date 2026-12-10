import { listBookings } from '@/features/bookings/service';

export default async function Home() {
  const bookings = await listBookings();
  return <ul>{bookings.map((b) => <li key={b.id}>{b.guest}</li>)}</ul>;
}
