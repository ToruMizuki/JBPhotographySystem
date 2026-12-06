export const BOOKING_TYPES = {
  SCHOOL_EVENT: "School event coverage",
  STUDIO_SESSION: "Studio session",
  REFER_TO_QUOTED_PACKAGE: "Booking from a quotation",
};

export const TIERS = {
  GRADUATION_PORTRAITS: "Graduation portraits",
  ID_SHOOTS: "ID shoots",
  CAMPUS_EVENTS: "Campus events",
};

export const PRINT_TYPES = { TARPAULIN: "Tarpaulin", MUG: "Mug" };

export const BOOKING_FLOW = ["PENDING", "CONFIRMED", "DECLINED"];
export const QUOTATION_FLOW = ["PENDING", "QUOTED", "CLOSED"];
export const PRINT_FLOW = ["RECEIVED", "IN_PRODUCTION", "READY_FOR_PICKUP", "COMPLETED"];
export const SLOT_STATUSES = ["OPEN", "HELD", "BOOKED", "BLOCKED"];

export const STATUS = {
  PENDING: { label: "Pending", color: "bg-sun" },
  CONFIRMED: { label: "Confirmed", color: "bg-sage" },
  DECLINED: { label: "Declined", color: "bg-blush" },
  QUOTED: { label: "Quoted", color: "bg-sage" },
  CLOSED: { label: "Closed", color: "bg-sand" },
  RECEIVED: { label: "Received", color: "bg-sun" },
  IN_PRODUCTION: { label: "In production", color: "bg-sand" },
  READY_FOR_PICKUP: { label: "Ready for pickup", color: "bg-sage" },
  COMPLETED: { label: "Completed", color: "bg-ink text-cream" },
  OPEN: { label: "Open", color: "bg-sage" },
  HELD: { label: "Held", color: "bg-sun" },
  BOOKED: { label: "Booked", color: "bg-sand" },
  BLOCKED: { label: "Blocked", color: "bg-blush" },
};
