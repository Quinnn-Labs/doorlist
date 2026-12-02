import { publicEvent, revokeStaffCode, rotateStaffCode } from '../../../../../lib/doorlist.js'
import { withOwnedEvent } from '../../../../../lib/http.js'
import { failure, json } from '../../../../../lib/server.js'

export function POST(request, { params }) {
  return withOwnedEvent(request, params, async (event) => {
    try {
      const { code, event: updated } = await rotateStaffCode(event)
      return json({ code, event: publicEvent(updated, true) })
    } catch (err) {
      return failure(err)
    }
  })
}

export function DELETE(request, { params }) {
  return withOwnedEvent(request, params, async (event) => {
    try {
      return json({ event: publicEvent(await revokeStaffCode(event), true) })
    } catch (err) {
      return failure(err)
    }
  })
}
