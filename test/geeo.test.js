const test = require('node:test')
const assert = require('node:assert/strict')
const { GeeoWS, POI, AirBeacon } = require('../lib/index.js')

function makeMockGeeoWS() {
	const sent = []
	const geeo = new GeeoWS('ws://localhost:8000/ws')
	geeo.ws = {
		send(payload) {
			sent.push(JSON.parse(payload))
		},
		close() {}
	}
	return { geeo, sent }
}

test('View tracks agents enter, move, publicData update, and leave (deletes cleanly)', () => {
	const { geeo } = makeMockGeeoWS()
	const events = []

	geeo.view.on('agentEntered', (a) => events.push(['entered', a.id, a.pos, a.publicData]))
	geeo.view.on('agentMoved', (a) => events.push(['moved', a.id, a.pos, a.publicData]))
	geeo.view.on('agentLeft', (a) => events.push(['left', a.id]))

	geeo.view._receiveMessage([
		{ agent_id: 'a1', pos: [1, 2], publicData: { name: 'Alice' }, entered: true }
	])
	assert.equal(geeo.view.getAgents().length, 1)
	assert.deepEqual(geeo.view.getAgents()[0].pos, [1, 2])

	geeo.view._receiveMessage([
		{ agent_id: 'a1', pos: [3, 4] }
	])
	assert.deepEqual(geeo.view.getAgents()[0].pos, [3, 4])
	assert.deepEqual(geeo.view.getAgents()[0].publicData, { name: 'Alice' })

	geeo.view._receiveMessage([
		{ agent_id: 'a1', pos: [3, 4], publicData: { name: 'Alice', hp: 99 } }
	])
	assert.deepEqual(geeo.view.getAgents()[0].publicData, { name: 'Alice', hp: 99 })

	geeo.view._receiveMessage([
		{ agent_id: 'a1', left: true },
		{ agent_id: 'unknown', left: true }
	])
	assert.equal(geeo.view.getAgents().length, 0)
	assert.equal(geeo.view.agents.a1, undefined)
	assert.equal(events.length, 4)
})

test('View tracks POIs enter and leave (deletes cleanly)', () => {
	const { geeo } = makeMockGeeoWS()
	const events = []

	geeo.view.on('poiEntered', (p) => events.push(['entered', p.id, p.pos, p.creator]))
	geeo.view.on('poiLeft', (p) => events.push(['left', p.id]))

	geeo.view._receiveMessage([
		{ poi_id: 'p1', pos: [10, 20], publicData: { kind: 'shop' }, creator: 'a1', entered: true }
	])
	assert.equal(geeo.view.getPois().length, 1)
	assert.equal(geeo.view.getPois()[0].id, 'p1')

	geeo.view._receiveMessage([
		{ poi_id: 'p1', left: true },
		{ poi_id: 'missing', left: true }
	])
	assert.equal(geeo.view.getPois().length, 0)
	assert.equal(geeo.view.pois.p1, undefined)
	assert.equal(events.length, 2)
})

test('GeeoWS normalizes POI, AirBeacon, and publicData wire payloads', () => {
	const { geeo, sent } = makeMockGeeoWS()

	const poi = new POI('p1', [1, 2], { title: 'Cafe' }, 'a1')
	geeo.addPOI(poi)
	geeo.removePOI(poi)
	geeo.removePOI('p2')

	const ab = new AirBeacon('b1', [0, 0, 5, 5], { zone: 'spawn' }, 'a1')
	geeo.addAirBeacon(ab)
	geeo.removeAirBeacon(ab)
	geeo.removeAirBeacon('b2')

	geeo.setPublicData({ score: 42 })

	assert.deepEqual(sent, [
		{ createPOI: { poi_id: 'p1', pos: [1, 2], publicData: { title: 'Cafe' }, creator: 'a1' } },
		{ removePOI: { poi_id: 'p1' } },
		{ removePOI: { poi_id: 'p2' } },
		{ createAirBeacon: { ab_id: 'b1', pos: [0, 0, 5, 5], publicData: { zone: 'spawn' }, creator: 'a1' } },
		{ removeAirBeacon: { ab_id: 'b1' } },
		{ removeAirBeacon: { ab_id: 'b2' } },
		{ publicData: { score: 42 } }
	])
})
