import { randomUUID } from 'node:crypto';
import type { Booking, BookingInput } from '../shared/booking.ts';
import { isSlot } from '../shared/booking.ts';
import { getFreeSeats } from '../shared/availability.ts';
import { MAX_SEATS_PER_BOOKING } from '../shared/slots.ts';
import { store } from './store.ts';
import { HttpError } from './http.ts';

// Чтение уже работает. Параметр url понадобится только для бонуса Д1.
export async function listBookings(_url: URL): Promise<Booking[]> {
  return store.list();
}

// HW-Б2: создание заявки. Тело запроса — недоверенный unknown.
// Проверьте поля и свободные места сеанса; запись выполняет store.edit.
function readBookingInput(body: unknown): BookingInput {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new HttpError(400, 'INVALID_INPUT', 'Отправьте объект с полями name, seats и slot.');
  }
  const { name, seats, slot } = body as Record<string, unknown>;
  if (typeof name !== 'string' || name.trim() === '') {
    throw new HttpError(400, 'INVALID_INPUT', 'Укажите имя участника.');
  }
  if (typeof seats !== 'number' || !Number.isInteger(seats) || seats < 1 || seats > MAX_SEATS_PER_BOOKING) {
    throw new HttpError(400, 'INVALID_INPUT', `Число участников должно быть целым от 1 до ${MAX_SEATS_PER_BOOKING}.`);
  }
  if (!isSlot(slot)) {
    throw new HttpError(400, 'INVALID_INPUT', 'Сеанс должен быть morning или evening.');
  }
  return { name: name.trim(), seats, slot };
}

export async function createBooking(body: unknown): Promise<Booking> {
  const input = readBookingInput(body);
  return store.edit((draft) => {
    const free = getFreeSeats(draft, input.slot);
    if (input.seats > free) {
      throw new HttpError(409, 'NOT_ENOUGH_SEATS', `Недостаточно мест на сеансе. Свободно: ${free}.`);
    }
    const booking: Booking = {
      id: randomUUID(),
      name: input.name,
      seats: input.seats,
      status: 'new',
      source: 'web',
      slot: input.slot,
    };
    draft.push(booking);
    return booking;
  });
}

// HW-Б3: отмена заявки и повтор отмены.
export async function cancelBooking(id: string, body: unknown): Promise<Booking> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)
    || (body as Record<string, unknown>).status !== 'cancelled') {
    throw new HttpError(400, 'INVALID_CANCEL', 'Отправьте объект {"status":"cancelled"}.');
  }
  return store.edit((draft) => {
    const booking = draft.find((item) => item.id === id);
    if (!booking) throw new HttpError(404, 'NOT_FOUND', 'Заявка не найдена.');
    booking.status = 'cancelled';
    return booking;
  });
}
