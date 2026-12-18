// Pure JavaScript one-hidden-layer tanh network with one score per legal actor.
export class NeuralPolicy {
  constructor(model, { id = model.id ?? 'model' } = {}) {
    this.id = id;
    const src = model.weights || model;
    this.inputDim = model.inputDim;
    this.hidden = model.hidden;
    this.w1 = Float32Array.from(src.w1);
    this.b1 = Float32Array.from(src.b1);
    this.w2 = Float32Array.from(src.w2);
    this.b2 = Number(src.b2);
    if (this.w1.length !== this.hidden * this.inputDim || this.b1.length !== this.hidden || this.w2.length !== this.hidden) {
      throw new Error('Neural model dimension mismatch');
    }
    this._pre = new Float64Array(this.hidden);
  }

  score(state, action) {
    const h = this.hidden;
    const s = state.length;
    const d = this.inputDim;
    if (s + action.length !== d) throw new Error('Feature dimension mismatch: ' + (s + action.length) + ' vs ' + d);
    let out = this.b2;
    for (let j = 0; j < h; j++) {
      let z = this.b1[j];
      const off = j * d;
      for (let i = 0; i < s; i++) z += this.w1[off + i] * state[i];
      for (let i = 0; i < action.length; i++) z += this.w1[off + s + i] * action[i];
      z = Math.tanh(z);
      this._pre[j] = z;
      out += this.w2[j] * z;
    }
    return out;
  }

  select(decision, candidateIndices = null) {
    const indices = candidateIndices || decision.candidates.map((_, i) => i);
    if (!indices.length) throw new Error('No legal candidates supplied');
    let bestIndex = indices[0];
    let bestScore = -Infinity;
    const scores = [];
    for (const i of indices) {
      const c = decision.candidates[i];
      const score = this.score(decision.state, c.x);
      scores.push({ index: i, value: c.value, score });
      if (score > bestScore || (score === bestScore && i < bestIndex)) {
        bestScore = score;
        bestIndex = i;
      }
    }
    scores.sort((a, b) => b.score - a.score || a.index - b.index);
    return { index: bestIndex, value: decision.candidates[bestIndex].value, score: bestScore, ranked: scores };
  }
}

export function modelFromWeights(weights, meta = {}) {
  return {
    ...meta,
    inputDim: meta.inputDim,
    hidden: meta.hidden,
    w1: Array.from(weights.w1),
    b1: Array.from(weights.b1),
    w2: Array.from(weights.w2),
    b2: weights.b2,
  };
}

export function compileModel(weights, meta) {
  return new NeuralPolicy(modelFromWeights(weights, meta), { id: meta.id });
}
