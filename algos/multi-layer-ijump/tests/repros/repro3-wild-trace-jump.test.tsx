import { expect, test } from "bun:test"
import { getDebugSvg } from "algos/infinite-grid-ijump-astar/tests/fixtures/get-debug-svg"
import { MultilayerIjump } from "algos/multi-layer-ijump/MultilayerIjump"
import type { SimpleRouteJson } from "autorouting-dataset/lib/solver-utils/SimpleRouteJson"
import type { Obstacle } from "autorouting-dataset/lib/types"

const cc1Connection = {
  name: "source_trace_18",
  pointsToConnect: [
    { x: -5.51, y: -15, layer: "top", pcb_port_id: "pcb_port_cc1_start" },
    {
      x: -1.2499339999999393,
      y: -17.55091295000011,
      layer: "top",
      pcb_port_id: "pcb_port_cc1_goal",
    },
  ],
}

const cc2Connection = {
  name: "source_trace_20",
  pointsToConnect: [
    { x: -5.51, y: -12, layer: "top", pcb_port_id: "pcb_port_cc2_start" },
    {
      x: 1.7500600000000759,
      y: -17.55091295000011,
      layer: "top",
      pcb_port_id: "pcb_port_cc2_goal",
    },
  ],
}

const obstacles: Obstacle[] = [
  {
    type: "rect",
    center: { x: -2.8999180000000706, y: -18.819388950000075 },
    width: 0.7500111999999999,
    height: 0.7500111999999999,
    layers: ["top", "inner1", "inner2", "bottom"],
    connectedTo: [],
  },
  {
    type: "rect",
    center: { x: 2.8999180000000706, y: -18.819388950000075 },
    width: 0.7500111999999999,
    height: 0.7500111999999999,
    layers: ["top", "inner1", "inner2", "bottom"],
    connectedTo: [],
  },
  {
    type: "oval",
    center: { x: -4.32511199999999, y: -18.594262350000122 },
    width: 1.1999975999999999,
    height: 1.9999959999999999,
    layers: ["top", "inner1", "inner2", "bottom"],
    connectedTo: ["pcb_plated_hole_2"],
  },
  ...[
    [-1.7500600000000759, "pcb_smtpad_0"],
    [-1.2499339999999393, "pcb_smtpad_1", "source_trace_18"],
    [-0.7500619999999572, "pcb_smtpad_2"],
    [-0.2499359999999342, "pcb_smtpad_3"],
    [0.2499359999999342, "pcb_smtpad_4"],
    [0.7500619999999572, "pcb_smtpad_5"],
    [1.2496799999998984, "pcb_smtpad_6"],
    [1.7500600000000759, "pcb_smtpad_7", "source_trace_20"],
    [-3.3500060000000076, "pcb_smtpad_8"],
    [-3.0500319999999874, "pcb_smtpad_9"],
    [-2.5499059999999645, "pcb_smtpad_10"],
    [-2.249932000000058, "pcb_smtpad_11"],
    [2.249932000000058, "pcb_smtpad_12"],
    [2.5501600000000053, "pcb_smtpad_13"],
  ].map(
    ([x, padId, traceId]) =>
      ({
        type: "rect",
        center: { x, y: -17.55091295000011 },
        width: 0.29999939999999997,
        height: 1.2999973999999999,
        layers: ["top"],
        connectedTo: traceId ? [padId, traceId] : [padId],
      }) as Obstacle,
  ),
  ...[
    [1.0875, -12, "pcb_smtpad_102", "source_trace_6"],
    [2.9125, -12, "pcb_smtpad_103", "source_trace_7"],
    [2.9125, -15, "pcb_smtpad_104", "source_trace_8", "source_trace_17"],
    [1.0875, -15, "pcb_smtpad_105", "source_trace_9", "source_trace_16"],
  ].map(
    ([x, y, ...connectedTo]) =>
      ({
        type: "rect",
        center: { x, y },
        width: 1.025,
        height: 1.4,
        layers: ["top"],
        connectedTo,
      }) as Obstacle,
  ),
  ...[
    [-5.51, -15, "pcb_smtpad_108", "source_trace_18"],
    [-4.49, -15, "pcb_smtpad_109", "source_trace_19"],
    [-5.51, -12, "pcb_smtpad_110", "source_trace_20"],
    [-4.49, -12, "pcb_smtpad_111", "source_trace_21"],
  ].map(
    ([x, y, ...connectedTo]) =>
      ({
        type: "rect",
        center: { x, y },
        width: 0.54,
        height: 0.64,
        layers: ["top"],
        connectedTo,
      }) as Obstacle,
  ),
]

const input: SimpleRouteJson = {
  minTraceWidth: 0.1,
  layerCount: 2,
  bounds: { minX: -8, maxX: 3, minY: -22, maxY: -10 },
  obstacles,
  connections: [cc1Connection, cc2Connection],
}

const inputCircuitJson = [
  {
    type: "pcb_board",
    pcb_board_id: "pcb_board_repro3",
    center: { x: -2.5, y: -16 },
    width: 12,
    height: 14,
    thickness: 1.4,
    num_layers: 2,
    material: "fr4",
  },
  ...obstacles.map((obstacle, index) => {
    if (obstacle.type === "oval") {
      return {
        type: "pcb_plated_hole",
        pcb_plated_hole_id: `pcb_plated_hole_repro3_${index}`,
        shape: "oval",
        x: obstacle.center.x,
        y: obstacle.center.y,
        outer_width: obstacle.width,
        outer_height: obstacle.height,
        layers: obstacle.layers,
      }
    }

    return {
      type: "pcb_smtpad",
      pcb_smtpad_id: `pcb_smtpad_repro3_${index}`,
      pcb_component_id: `pcb_component_repro3_${index}`,
      layer: obstacle.layers[0],
      shape: "rect",
      width: obstacle.width,
      height: obstacle.height,
      x: obstacle.center.x,
      y: obstacle.center.y,
    }
  }),
] as any

test("repro3 multilayer ijump makes a wild trace jump after nearby CC route", () => {
  const autorouter = new MultilayerIjump({
    input,
    debug: true,
    MAX_ITERATIONS: 1000,
  })
  const solution = autorouter.solveAndMapToTraces()
  const cc2Route = solution.find(
    (trace) => trace.pcb_trace_id === "pcb_trace_for_source_trace_20",
  )!.route

  expect(cc2Route).toMatchInlineSnapshot(`
    [
      {
        "layer": "top",
        "route_type": "wire",
        "width": 0.1,
        "x": -5.51,
        "y": -12,
      },
      {
        "layer": "top",
        "route_type": "wire",
        "width": 0.1,
        "x": -5.51,
        "y": -12.27,
      },
      {
        "layer": "top",
        "route_type": "wire",
        "width": 0.1,
        "x": -6.51,
        "y": -12.27,
      },
      {
        "layer": "top",
        "route_type": "wire",
        "width": 0.1,
        "x": -6.51,
        "y": -17.55091295000011,
      },
      {
        "layer": "top",
        "route_type": "wire",
        "width": 0.1,
        "x": -5.92511079999999,
        "y": -17.55091295000011,
      },
      {
        "layer": "top",
        "route_type": "wire",
        "width": 0.1,
        "x": -5.92511079999999,
        "y": -20.594260350000123,
      },
      {
        "layer": "top",
        "route_type": "wire",
        "width": 0.1,
        "x": 1.7500600000000759,
        "y": -20.594260350000123,
      },
      {
        "layer": "top",
        "route_type": "wire",
        "width": 0.1,
        "x": 1.7500600000000759,
        "y": -17.55091295000011,
      },
    ]
  `)
  ;(autorouter as any).debugSolutions = { wild_trace_jump_repro: solution }
  expect(
    getDebugSvg({ inputCircuitJson, autorouter, solution, rowHeight: 14 }),
  ).toMatchSvgSnapshot(import.meta.path)
})
