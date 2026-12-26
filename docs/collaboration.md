# Collaboration model

Planner, Designer, Builder and Fixer are the only permanent roles. Requirements analysis is invoked when needed by Planner or Designer.

Agents communicate directly through the shared message contract. Planner coordinates but is not a message broker. Builders may work in parallel, review each other's output, request corrections and revalidate fixes. Any agent may request review of a requirement, specification, plan, architecture decision or implementation.

A review cycle must include evidence, an explicit response, correction where accepted, and revalidation. Disagreements that cannot be resolved with evidence are escalated to Planner and then to the user when they involve unknown business behavior or material decisions.
