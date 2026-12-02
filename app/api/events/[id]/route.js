import { overview, publicEvent, updateEvent } from '../../../../lib/doorlist.js'
import { readJson, withOwnedEvent } from '../../../../lib/http.js'
import { failure, json, refuse } from '../../../../lib/server.js'

export function GET(request, { params }) {
  return withOwnedEvent(request, params, async (event) => {
    try {
      return json(await overview(event))
    } catch (err) {
      return failure(err)
    }
  })
}

export function PATCH(request, { params }) {
  return withOwnedEvent(request, params, async (event) => {
    try {
      const { event: updated, error } = await updateEvent(event, await readJson(request))
      return error ? refuse(error) : json({ event: publicEvent(updated, true) })
    } catch (err) {
      return failure(err)
    }
  })
}
