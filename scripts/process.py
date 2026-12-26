"""Generate BPMN 2.0 route views with editable diagram coordinates."""

import xml.etree.ElementTree as ET
from pathlib import Path

uri = "http://www.omg.org/spec/"
ns = {
    "bpmn": uri + "BPMN/20100524/MODEL",
    "bpmndi": uri + "BPMN/20100524/DI",
    "dc": uri + "DD/20100524/DC",
    "di": uri + "DD/20100524/DI",
}
for prefix, url in ns.items():
    ET.register_namespace(prefix, url)


def add(parent, tag, **kw):
    prefix, local = tag.split(":")
    return ET.SubElement(
        parent, "{" + ns[prefix] + "}" + local, {k: str(v) for k, v in kw.items()}
    )


def generate(state):
    future = state == "future"
    root = ET.Element(
        "{" + ns["bpmn"] + "}definitions",
        id="CaseStudy",
        targetNamespace="urn:procurement:routes",
    )
    proc = add(
        root,
        "bpmn:process",
        id=state,
        isExecutable="false",
        name=state.title() + " procurement routes",
    )
    diagram = add(root, "bpmndi:BPMNDiagram", id="Diagram")
    plane = add(diagram, "bpmndi:BPMNPlane", id="Plane", bpmnElement=state)
    nodes = {}

    def node(k, label, x, y, kind="task"):
        w, h = (148, 78) if kind == "task" else (48, 48)
        n = add(proc, "bpmn:" + kind, id=k, name=label)
        shape = add(plane, "bpmndi:BPMNShape", id=k + "_di", bpmnElement=k)
        add(shape, "dc:Bounds", x=x - w // 2, y=y - h // 2, width=w, height=h)
        nodes[k] = (n, x, y, w // 2)

    def edge(a, b, name=""):
        key = a + "_" + b
        add(proc, "bpmn:sequenceFlow", id=key, sourceRef=a, targetRef=b, name=name)
        add(nodes[a][0], "bpmn:outgoing").text = key
        add(nodes[b][0], "bpmn:incoming").text = key
        line = add(plane, "bpmndi:BPMNEdge", id=key + "_di", bpmnElement=key)
        _, x, y, w = nodes[a]
        _, u, v, t = nodes[b]
        pts = [(x + w, y), (u - t, v)]
        if y != v:
            pts[1:1] = [(x + w + 35, y), (x + w + 35, v)]
        for X, Y in pts:
            add(line, "di:waypoint", x=X, y=Y)

    node("Start", "", 45, 330, "startEvent")
    node(
        "Create",
        "Check price and pack size, then create item"
        if future
        else "Create order item",
        180,
        330,
    )
    node("Route", "Route", 335, 330, "exclusiveGateway")
    edge("Start", "Create")
    edge("Create", "Route")
    for i, (label, tasks) in enumerate(
        [
            ("GR first", ["Record goods receipt", "Record invoice receipt"]),
            (
                "Flexible GR",
                [
                    "Record goods and invoice receipts in either order",
                    "Remove block if needed",
                ],
            ),
            ("Two way", ["Record invoice against order"]),
            ("Consignment", ["Record goods receipt", "Settle separately"]),
        ]
    ):
        if i != 3:
            tasks += (
                ["Review match and reversal links", "Check due date"] if future else []
            ) + ["Clear invoice"]
        y = 75 + 170 * i
        last = "Route"
        for j, task in enumerate(tasks):
            k = f"Task{i}_{j}"
            node(k, task, 585 + j * 190, y)
            edge(last, k, label if j == 0 else "")
            last = k
        end = "End" + str(i)
        node(end, "", 585 + len(tasks) * 190, y, "endEvent")
        edge(last, end)
    ET.indent(root)
    target = Path("docs", state + ".bpmn")
    ET.ElementTree(root).write(target, encoding="utf-8", xml_declaration=True)
    tree = ET.parse(target)
    for f in tree.findall(".//bpmn:sequenceFlow", ns):
        assert f.get("sourceRef") in nodes and f.get("targetRef") in nodes
    assert len(plane.findall("bpmndi:BPMNShape", ns)) == len(nodes)


for state in ["current", "future"]:
    generate(state)
