import { useEffect, useState } from 'react';
import { fetchOrders } from './api.js';

export function OrdersPage() {
  const [orders, setOrders] = useState([]);
  useEffect(() => { fetchOrders().then(setOrders); }, []);
  return (
    <main>
      <h1>Pedidos</h1>
      <ul>{orders.map((o) => <li key={o.id}>{o.customer}: {o.total} EUR</li>)}</ul>
    </main>
  );
}
