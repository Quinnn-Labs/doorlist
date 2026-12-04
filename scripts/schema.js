const required = (type, extra = {}) => ({ type, nullable: false, ...extra })

export const schema = {
  events: {
    organizer_id: required('uuid'),
    title: required('text'),
    slug: required('text', { unique: true }),
    venue: 'text',
    about: 'text',
    starts_at: required('timestamptz'),
    capacity: required('integer'),
    rsvp_open: required('boolean', { default: true }),
    staff_code_hash: { type: 'text', unique: true },
    staff_code_expires_at: 'timestamptz',
    staff_code_version: required('integer', { default: 0 }),
  },
  tickets: {
    event_id: required('uuid'),
    holder_name: required('text'),
    holder_email: 'text',
    token_hash: required('text', { unique: true }),
    seat_key: required('text', { unique: true }),
    rsvp_key: { type: 'text', unique: true },
    source: required('text'),
    revoked_at: 'timestamptz',
  },
  checkins: {
    ticket_id: required('uuid', { unique: true }),
    event_id: required('uuid'),
    staff_name: 'text',
  },
}
