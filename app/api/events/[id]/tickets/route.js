import { issueTicket } from '../../../../../lib/doorlist.js'
import { appUrl, readJson, withOwnedEvent } from '../../../../../lib/http.js'
import { failure, json, refuse } from '../../../../../lib/server.js'

export function POST(request, { params }) {
  return withOwnedEvent(request, params, async (event) => {
    try {
      const body = await readJson(request)
      const { ticket, token, error, status } = await issueTicket(event, { name: body.name, email: body.email, source: 'issued' })
      if (error) return refuse(error, status)
      return json({ id: ticket.id, link: `${appUrl(request)}/t/${token}` }, 201)
    } catch (err) {
      return failure(err)
    }
  })
}
