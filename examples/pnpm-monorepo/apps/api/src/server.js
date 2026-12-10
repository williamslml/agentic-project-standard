import Fastify from 'fastify';
import { format } from '@plataforma/money';

const app = Fastify();
app.get('/price', async () => ({ price: format(1999) }));
app.listen({ port: Number(process.env.PORT ?? 3000) });
