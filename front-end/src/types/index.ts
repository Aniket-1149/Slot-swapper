export const EventStatus = {
  BUSY: 'BUSY',
  SWAPPABLE: 'SWAPPABLE',
  SWAP_PENDING: 'SWAP_PENDING'
} as const;

export type EventStatus = typeof EventStatus[keyof typeof EventStatus];

export const SwapRequestStatus = {
  PENDING: 'PENDING',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED'
} as const;

export type SwapRequestStatus = typeof SwapRequestStatus[keyof typeof SwapRequestStatus];

export interface User {
  _id: string;
  name: string;
  email: string;
}

export interface Event {
  _id: string;
  title: string;
  startTime: string;
  endTime: string;
  status: EventStatus;
  userId: User | string;
  createdAt: string;
}

export interface SwapRequest {
  _id: string;
  requesterId: User;
  requesterSlotId: Event;
  targetUserId: User;
  targetSlotId: Event;
  status: SwapRequestStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

export interface SwapRequestsResponse {
  incoming: SwapRequest[];
  outgoing: SwapRequest[];
}
