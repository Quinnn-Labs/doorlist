import { revokeTicket } from '../../../../../../lib/doorlist.js'
import { withOwnedEvent } from '../../../../../../lib/http.js'
import { failure, json, refuse } from '../../../../../../lib/server.js'

export function DELETE(request, { params }) {
  return withOwnedEvent(request, params, async (event) => {
    try {
      const { ticketId } = await params
      return (await revokeTicket(event, ticketId)) ? json({ revoked: true }) : refuse('Ticket not found.', 404)
    } catch (err) {
      return failure(err)
    }
  })
}
