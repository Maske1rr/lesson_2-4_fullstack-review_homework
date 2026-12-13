// HW-Б1: расчёт мест одного сеанса.
// Экспортируйте countTakenSeats(bookings, slot) и getFreeSeats(bookings, slot).
// Модуль используют сервер (проверка POST) и браузер (показ остатка).
// Здесь не должно быть DOM, HTTP и изменения переданного массива.
import type { Booking, Slot } from './booking.ts';
import { SLOT_CAPACITY } from './slots.ts';

export function countTakenSeats(bookings: readonly Booking[], slot: Slot): number {
  return bookings.reduce(
    (sum, booking) => booking.slot === slot && booking.status !== 'cancelled' ? sum + booking.seats : sum,
    0,
  );
}

export function getFreeSeats(bookings: readonly Booking[], slot: Slot): number {
  return SLOT_CAPACITY[slot] - countTakenSeats(bookings, slot);
}
