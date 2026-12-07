"use strict";

Object.defineProperty(exports, "__esModule", {
	value: true
});
exports.GeeoHTTP = exports.AirBeacon = exports.POI = exports.Agent = exports.View = exports.GeeoWS = undefined;

var _createClass = function () { function defineProperties(target, props) { for (var i = 0; i < props.length; i++) { var descriptor = props[i]; descriptor.enumerable = descriptor.enumerable || false; descriptor.configurable = true; if ("value" in descriptor) descriptor.writable = true; Object.defineProperty(target, descriptor.key, descriptor); } } return function (Constructor, protoProps, staticProps) { if (protoProps) defineProperties(Constructor.prototype, protoProps); if (staticProps) defineProperties(Constructor, staticProps); return Constructor; }; }();

exports.debounce = debounce;

var _wolfy87Eventemitter = require("wolfy87-eventemitter");

var _wolfy87Eventemitter2 = _interopRequireDefault(_wolfy87Eventemitter);

function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; }

function _classCallCheck(instance, Constructor) { if (!(instance instanceof Constructor)) { throw new TypeError("Cannot call a class as a function"); } }

function _possibleConstructorReturn(self, call) { if (!self) { throw new ReferenceError("this hasn't been initialised - super() hasn't been called"); } return call && (typeof call === "object" || typeof call === "function") ? call : self; }

function _inherits(subClass, superClass) { if (typeof superClass !== "function" && superClass !== null) { throw new TypeError("Super expression must either be null or a function, not " + typeof superClass); } subClass.prototype = Object.create(superClass && superClass.prototype, { constructor: { value: subClass, enumerable: false, writable: true, configurable: true } }); if (superClass) Object.setPrototypeOf ? Object.setPrototypeOf(subClass, superClass) : subClass.__proto__ = superClass; }

function debounce(fn, delay) {
	var timer = null;
	return function () {
		var context = this,
		    args = arguments;
		clearTimeout(timer);
		timer = setTimeout(function () {
			fn.apply(context, args);
		}, delay);
	};
}

/**
 * GeeoWS helps manage a Websocket connection to a Geeo instance.
 * 
 * Some GeeoWS connections allow the use of .view to watch objects, some allow the move() function, 
 * some allow the creation of POIs or AirBeacons, but some don't: it all depends on the capabilities offered
 * by the token used in GeeoWS#connect.
 * @extends EventEmitter
 * @property {Websocket} ws - the actual socket
 * @property {View} view - the view object
 */

var GeeoWS = exports.GeeoWS = function (_EventEmitter) {
	_inherits(GeeoWS, _EventEmitter);

	/**
  * Creates a new GeeoWS
  * @param {string} wsURL - the websocket URL connection string
  */
	function GeeoWS(wsURL) {
		_classCallCheck(this, GeeoWS);

		var _this = _possibleConstructorReturn(this, (GeeoWS.__proto__ || Object.getPrototypeOf(GeeoWS)).call(this));

		_this.wsURL = wsURL;
		_this.ws = null;
		_this.position = null;
		_this.view = new View(_this);
		return _this;
	}

	/**
  * Connect to the WS server with a JWT token
  * @param {string} token - a JWT token signed for the WS server
  * @fires GeeoWS#connect
  * @fires GeeoWS#error
  * @fires GeeoWS#viewUpdated
  * @fires GeeoWS#close
  */


	_createClass(GeeoWS, [{
		key: "connect",
		value: function connect(token) {
			this.ws = new WebSocket(this.wsURL + "?token=" + token);

			this.ws.onopen = function () {
				/**
     * Connect event when the websocket is connected
     * @event GeeoWS#connect
     */
				this.emit("connect");
			}.bind(this);
			this.ws.onerror = function (err) {
				/**
     * Error event when an error occurs on the websocket
     * @event GeeoWS#error
     */
				this.emit("error", err);
			}.bind(this);
			this.ws.onmessage = function (message) {
				var arr = JSON.parse(message.data);
				if (arr.error) {
					return this.emit("error", arr);
				}
				this.view._receiveMessage(arr);
				/**
     * Event sent when the view is updated
     * @event GeeoWS#viewUpdated
     */
				this.emit("viewUpdated");
			}.bind(this);
			this.ws.onclose = function (err) {
				/**
     * Close event when the websocket is closed
     * @event GeeoWS#close
     */
				this.emit("close", err);
			}.bind(this);
		}

		/**
   * Move the agent to a specific location
   * @param {number} lon - the longitude 
   * @param {number} lat - the latitude
   */

	}, {
		key: "move",
		value: function move(lon, lat) {
			this.position = [lon, lat];
			this.ws.send(JSON.stringify({ agentPosition: this.position }));
		}

		/**
   * Get the current agent location
   * @returns {number[]} an array with [lon, lat]
   */

	}, {
		key: "getPosition",
		value: function getPosition() {
			return this.position;
		}

		/**
   * Update the agent's public data
   * @param {Object} publicData - the public data object
   */

	}, {
		key: "setPublicData",
		value: function setPublicData(publicData) {
			this.ws.send(JSON.stringify({ publicData: publicData }));
		}

		/**
   * Add a point of interest
   * @param {POI|Object} poi - the point of interest to add
   */

	}, {
		key: "addPOI",
		value: function addPOI(poi) {
			var payload = {
				poi_id: poi.poi_id || poi.id,
				pos: poi.pos,
				publicData: poi.publicData,
				creator: poi.creator
			};
			this.ws.send(JSON.stringify({ createPOI: payload }));
		}

		/**
   * Remove a point of interest
   * @param {POI|Object|string} poi - the point of interest (or its ID) to remove
   */

	}, {
		key: "removePOI",
		value: function removePOI(poi) {
			var poi_id = typeof poi === 'string' ? poi : poi.poi_id || poi.id;
			this.ws.send(JSON.stringify({ removePOI: { poi_id: poi_id } }));
		}

		/**
   * Add an Air Beacon
   * @param {AirBeacon|Object} ab - the air beacon to add
   */

	}, {
		key: "addAirBeacon",
		value: function addAirBeacon(ab) {
			var payload = {
				ab_id: ab.ab_id || ab.id,
				pos: ab.pos,
				publicData: ab.publicData,
				creator: ab.creator
			};
			this.ws.send(JSON.stringify({ createAirBeacon: payload }));
		}

		/**
   * Remove an Air Beacon
   * @param {AirBeacon|Object|string} ab - the air beacon (or its ID) to remove
   */

	}, {
		key: "removeAirBeacon",
		value: function removeAirBeacon(ab) {
			var ab_id = typeof ab === 'string' ? ab : ab.ab_id || ab.id;
			this.ws.send(JSON.stringify({ removeAirBeacon: { ab_id: ab_id } }));
		}

		/**
   * Close the WebSocket connection
   */

	}, {
		key: "close",
		value: function close() {
			this.ws.close();
		}
	}]);

	return GeeoWS;
}(_wolfy87Eventemitter2.default);

/**
 * View contains all the features related to the viewport.
 * You can use it only if your token allows it.
 * @extends EventEmitter
 */


var View = exports.View = function (_EventEmitter2) {
	_inherits(View, _EventEmitter2);

	/**
  * @private
  * @param {GeeoWS} parent 
  */
	function View(parent) {
		_classCallCheck(this, View);

		var _this2 = _possibleConstructorReturn(this, (View.__proto__ || Object.getPrototypeOf(View)).call(this));

		_this2.parent = parent;
		_this2.position = null;
		_this2.pois = {};
		_this2.agents = {};
		return _this2;
	}

	/**
  * Move the ViewPort
  * @param {number} lon1 the lower left point longitude
  * @param {number} lat1 the lower left point latitude
  * @param {number} lon2 the upper right point longitude
  * @param {number} lat2 the upper right point latitude
  */


	_createClass(View, [{
		key: "move",
		value: function move(lon1, lat1, lon2, lat2) {
			this.position = [lon1, lat1, lon2, lat2];
			this.parent.ws.send(JSON.stringify({ viewPosition: this.position }));
		}

		/**
   * Get the current Viewport
   * @returns {number[]} an array with [lon1, lat1, lon2, lat2]
   */

	}, {
		key: "getPosition",
		value: function getPosition() {
			return this.position;
		}

		/**
   * Returns all points of interest in the view
   * @returns {Array.POI} the array of pois
   */

	}, {
		key: "getPois",
		value: function getPois() {
			var _this3 = this;

			return Object.keys(this.pois).map(function (k) {
				return _this3.pois[k];
			});
		}

		/**
   * Returns all agents in the view
   * @returns {Array.Agent} the array of agents
   */

	}, {
		key: "getAgents",
		value: function getAgents() {
			var _this4 = this;

			return Object.keys(this.agents).map(function (k) {
				return _this4.agents[k];
			});
		}

		/** 
   * @private
   * @fires View#agentEntered
   * @fires View#agentMoved
   * @fires View#agentLeft
   * @fires View#poiEntered
   * @fires View#poiMoved
   * @fires View#poiLeft
   */

	}, {
		key: "_receiveMessage",
		value: function _receiveMessage(message) {
			var _this5 = this;

			message.forEach(function (update) {
				if (update.agent_id) {
					if (update.entered) {
						var agent = new Agent(update.agent_id, update.pos, update.publicData);
						_this5.agents[agent.id] = agent;
						/**
       * Event sent when a new agent becomes visible in the view
       * @event View#agentEntered
       * @type {Agent}
      	 * @property {string} id - the ID of the agent
      	 * @property {number[]} pos - the position of the agent as [lon, lat]
      	 * @property {Object} publicData - the public data of the agent 
       */
						_this5.emit("agentEntered", agent);
					} else if (update.left) {
						var _agent = _this5.agents[update.agent_id];
						if (!_agent) {
							return;
						}
						delete _this5.agents[update.agent_id];
						/**
       * Event sent when an agent becomes invisible in the view
       * @event View#agentLeft
       * @type {Agent}
      	 * @property {string} id - the ID of the agent
      	 * @property {number[]} pos - the position of the agent as [lon, lat]
      	 * @property {Object} publicData - the public data of the agent 
       */
						_this5.emit("agentLeft", _agent);
					} else {
						var _agent2 = _this5.agents[update.agent_id];
						if (!_agent2) {
							console.log(update);
							return;
						}
						if (update.pos !== undefined) {
							_agent2.pos = update.pos;
						}
						if (update.publicData !== undefined) {
							_agent2.publicData = update.publicData;
						}
						/**
       * Event sent when an agent moves
       * @event View#agentMoved
       * @type {Agent}
      	 * @property {string} id - the ID of the agent
      	 * @property {number[]} pos - the position of the agent as [lon, lat]
      	 * @property {Object} publicData - the public data of the agent 
       */
						_this5.emit("agentMoved", _agent2);
					}
				} else if (update.poi_id) {
					if (update.entered && update.pos != undefined) {
						var poi = new POI(update.poi_id, update.pos, update.publicData, update.creator);
						_this5.pois[poi.id] = poi;
						/**
       * Event sent when a new POI becomes visible in the view
       * @event View#poiEntered
       * @type {POI}
       * @property {string} id - the ID of the POI
       * @property {number[]} pos - the position of the POI as [lon, lat]
      	 * @property {Object} publicData - the public data of the POI 
       * @property {string} creator - the ID of the creator of the POI
       */
						_this5.emit("poiEntered", poi);
					}
					if (update.left) {
						var _poi = _this5.pois[update.poi_id];
						if (!_poi) {
							return;
						}
						delete _this5.pois[update.poi_id];
						/**
       * Event sent when a POI becomes invisible for the view
       * @event View#poiLeft
       * @type {POI}
       * @property {string} id - the ID of the POI
       * @property {number[]} pos - the position of the POI as [lon, lat]
      	 * @property {Object} publicData - the public data of the POI 
       * @property {string} creator - the ID of the creator of the POI
       */
						_this5.emit("poiLeft", _poi);
					}
				}
			});
		}
	}]);

	return View;
}(_wolfy87Eventemitter2.default);

/**
 * Agent models a transient moving agent
 * @property {string} id - the ID of the agent
 * @property {number[]} pos - the position of the agent as [lon, lat]
 * @property {Object} publicData - the public data of the agent 
 */


var Agent = exports.Agent = function Agent(id, pos, publicData) {
	_classCallCheck(this, Agent);

	this.id = id;
	this.pos = pos;
	this.publicData = publicData;
};

/**
 * POI models a persistent immovable point of interest
 * @property {string} id - the ID of the POI
 * @property {number[]} pos - the position of the POI as [lon, lat]
 * @property {Object} publicData - the public data of the POI 
 * @property {string} creator - the ID of the creator of the POI
 */


var POI = exports.POI = function POI(id, pos, publicData, creator) {
	_classCallCheck(this, POI);

	this.id = id;
	this.pos = pos;
	this.publicData = publicData;
	this.creator = creator;
};

/**
 * AirBeacon models a persistent immovable Air Beacon
 * @property {string} id - the ID of the AirBeacon
 * @property {number[]} pos - the position of the AirBeacon as [lon1, lat1, lon2, lat2]
 * @property {Object} publicData - the public data of the AirBeacon 
 * @property {string} creator - the ID of the creator of the AirBeacon
 */


var AirBeacon = exports.AirBeacon = function AirBeacon(id, pos, publicData, creator) {
	_classCallCheck(this, AirBeacon);

	this.id = id;
	this.pos = pos;
	this.publicData = publicData;
	this.creator = creator;
};

/**
 * GeeoHTTP let's you connect to the Geeo HTTP RESTful API
 */


var GeeoHTTP = exports.GeeoHTTP = function () {

	/**
  * Creates a new HTTP connection to Geeo
  * @param {string} httpURL - The HTTP endpoint URL
  */
	function GeeoHTTP(httpURL) {
		_classCallCheck(this, GeeoHTTP);

		this.httpURL = httpURL;
	}

	/**
  * Get a guest token from server. Only possible with development routes allowed
  * @param {string} agentId - The ID to use for the agent
  * @param {string} viewPortId - The ID to use for the viewport
  */


	_createClass(GeeoHTTP, [{
		key: "getGuestToken",
		value: function getGuestToken(agentId, viewPortId) {
			return fetch(this.httpURL + "/api/dev/token?viewId=" + viewPortId + "&agId=" + agentId).then(function (response) {
				if (response.ok) {
					return response.text();
				} else {
					throw new Error("Can't get JWT Token (status=" + response.status + ")");
				}
			});
		}

		/**
   * Create a new Point of Interest
   * @param {String} token - A JWT token with HTTP capability
   * @param {String} poi_id - The ID for the POI
   * @param {number[]} pos  - The coords of the POI
   * @param {Object} publicData - The public data
   * @param {String} creator - The creator id
   */

	}, {
		key: "createPOI",
		value: function createPOI(token, poi_id, pos, publicData, creator) {
			return fetch(this.httpURL + "/api/v1/POI", {
				headers: { "X-GEEO-TOKEN": token },
				method: 'POST',
				body: JSON.stringify({
					poi_id: poi_id, pos: pos, publicData: publicData, creator: creator
				})
			}).then(function (response) {
				if (response.ok) {
					return response.json();
				} else {
					throw new Error("Can't create POI");
				}
			});
		}

		/**
   * Delete a POI
   * @param {String} token - a JWT token with HTTP capability 
   * @param {String} poi_id - The ID of the poi to remove
   */

	}, {
		key: "deletePOI",
		value: function deletePOI(token, poi_id) {
			return fetch(this.httpURL + "/api/v1/POI", {
				headers: { "X-GEEO-TOKEN": token },
				method: 'DELETE',
				body: JSON.stringify({
					poi_id: poi_id
				})
			}).then(function (response) {
				if (response.ok) {
					return response.json();
				} else {
					throw new Error("Can't remove POI");
				}
			});
		}

		/**
   * Create a new Air Beacon
   * @param {String} token - A JWT token with HTTP capability
   * @param {String} ab_id - The ID for the AirBeacon
   * @param {number[]} pos  - The coords of the AirBeacon
   * @param {Object} publicData - The public data
   * @param {String} creator - The creator id
   */

	}, {
		key: "createAirBeacon",
		value: function createAirBeacon(token, ab_id, pos, publicData, creator) {
			return fetch(this.httpURL + "/api/v1/airbeacon", {
				headers: { "X-GEEO-TOKEN": token },
				method: 'POST',
				body: JSON.stringify({
					ab_id: ab_id, pos: pos, publicData: publicData, creator: creator
				})
			}).then(function (response) {
				if (response.ok) {
					return response.json();
				} else {
					throw new Error("Can't create AirBeacon");
				}
			});
		}

		/**
   * Delete an AirBeacon
   * @param {String} token - a JWT token with HTTP capability 
   * @param {String} ab_id - The ID of the AirBeacon to remove
   */

	}, {
		key: "deleteAirBeacon",
		value: function deleteAirBeacon(token, ab_id) {
			return fetch(this.httpURL + "/api/v1/airbeacon", {
				headers: { "X-GEEO-TOKEN": token },
				method: 'DELETE',
				body: JSON.stringify({
					ab_id: ab_id
				})
			}).then(function (response) {
				if (response.ok) {
					return response.json();
				} else {
					throw new Error("Can't remove AirBeacon");
				}
			});
		}
	}]);

	return GeeoHTTP;
}();