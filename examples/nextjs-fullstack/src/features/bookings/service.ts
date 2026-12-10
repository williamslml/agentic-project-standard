import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

export const listBookings = () => db.booking.findMany({ orderBy: { date: 'asc' } });
export const createBooking = (guest: string, date: Date) => db.booking.create({ data: { guest, date } });
