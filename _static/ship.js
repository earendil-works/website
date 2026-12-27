// Local coordinates: +x towards the prow, +y up, +z across the deck.
// Each vertex carries a shade of grey and, on the sail, cloth coordinates.
function buildShip() {
  const vertices = [];
  function surface(columns, rows, point) {
    let previous;
    for (let j = 0; j <= rows; j++) {
      const row = [];
      for (let i = 0; i <= columns; i++) {
        row.push(point(i / columns, j / rows));
        if (i && j) {
          vertices.push(...previous[i - 1], ...previous[i], ...row[i - 1],
                        ...row[i - 1], ...previous[i], ...row[i]);
        }
      }
      previous = row;
    }
  }

  // Loft the hull between the keel and the rail. Both ends of the rail
  // sweep up to fine points above the waterline.
  function curve(t, a, b, c, d) {
    const s = 1 - t;
    return a.map((n, i) => s ** 3 * n + 3 * s * t * (s * b[i] + t * c[i]) + t ** 3 * d[i]);
  }

  function hull(u, v, side) {
    const rail = u < 0.5
      ? curve(u * 2, [-8.7, 9.7, 0], [-10.4, 3.2, 2.4], [-6, 2.1, 3.1], [0, 2.1, 3.2])
      : curve(u * 2 - 1, [0, 2.1, 3.2], [6.8, 2.1, 3.2], [12.4, 1.6, 1.5], [9.4, 7.8, 0]);
    const keel = [-6 + 12 * u, -2.6, 0];
    const belly = Math.sin(v * Math.PI);
    return [
      keel[0] * (1 - v) + rail[0] * v + (2 * u - 1) ** 5 * belly * 2.7,
      keel[1] + (rail[1] - keel[1]) * v ** 1.7,
      side * rail[2] * Math.sin(v * 1.56)
    ];
  }

  for (const side of [-1, 1]) {
    surface(48, 16, (u, v) => {
      const plank = 0.07 * (Math.round(v * 16) % 2);
      const shade = 0.04 + 0.31 * v + plank + 0.12 * u ** 6 + 0.18 * Math.exp(-u * 16);
      return [...hull(u, v, side), shade, 0, 0];
    });
    surface(48, 1, (u, v) => [...hull(u, 0.974 + 0.026 * v, side), 0.84, 0, 0]);

    // Two pairs of swept cheeks, with a bright lip on the windward edge.
    function wing(root, edge) {
      surface(12, 16, (u, v) => {
        const a = curve(v, ...root);
        const b = curve(v, ...edge);
        const [x, y, z] = a.map((n, i) => n + (b[i] - n) * u);
        const feather = 0.16 * (Math.round(v * 16) % 2);
        const shade = 0.18 + 0.24 * u + feather + 0.16 * v + 0.36 * u ** 10;
        return [x, y, side * z, shade, 0, 0];
      });
    }
    const fore = [-2.8, 10.3, 3];
    wing([[0.2, 1.3, 3.2], [1.9, 4.1, 3.5], [-3.6, 6.4, 3.1], fore],
         [[7.6, 1.1, 2.4], [6.2, 4, 3.3], [-3.2, 5.2, 3.1], fore]);
    const aft = [-7.8, 8.6, 2.3];
    wing([[-9.5, 0, 0], [-11, 4, 0.6], [-8.7, 5.1, 2.6], aft],
         [[-4.1, 1, 3], [-7.9, 2.3, 2.9], [-8.6, 6.7, 2.4], aft]);
  }
  surface(48, 1, (u, v) => [...hull(u, 0.94, 2 * v - 1), 0.1 + 0.47 * u ** 7, 0, 0]);

  // Spars and stays, tapered towards the masthead.
  function spar(a, b, radius, tip = radius) {
    const [dx, dy, dz] = b.map((n, i) => n - a[i]);
    const angle = Math.atan2(dz, dx);
    const slope = Math.atan2(dy, Math.hypot(dx, dz));
    surface(6, 1, (u, v) => {
      const r = radius + (tip - radius) * v;
      const s = Math.sin(u * 2 * Math.PI);
      const c = Math.cos(u * 2 * Math.PI);
      return [a[0] + dx * v - r * (s * Math.sin(angle) + c * Math.sin(slope) * Math.cos(angle)),
              a[1] + dy * v + r * c * Math.cos(slope),
              a[2] + dz * v + r * (s * Math.cos(angle) - c * Math.sin(slope) * Math.sin(angle)),
              0.31 + c * 0.22, 0, 0];
    });
  }
  const peak = [0, 24.7, 0];
  const hounds = [0, 20.3, 0];
  spar([0, 1, 0], peak, 0.25, 0.055);
  spar([0, 20, 0], [0, 21.3, 0], 0.32, 0.16);

  // The yard is braced across the deck, with one end lifted. Wind pushes
  // the cloth out ahead of the mast, particularly along the free leech.
  function cloth(x, v) {
    const arch = Math.sin(v * Math.PI);
    const reach = 0.4 + (6.6 + 0.9 * x - 1.8 * x * x) * arch + 3.2 * v;
    const width = x * (10.6 + arch - 0.6 * v);
    return [0.28 * width + 0.96 * reach,
            20.3 + 1.7 * x - (11.4 + 0.7 * x + 1.45 * x * x) * v,
            -0.96 * width + 0.28 * reach];
  }
  surface(40, 28, (u, v) => {
    const x = 2 * u - 1;
    return [...cloth(x, v), 1, x, 2 * v - 1];
  });
  spar(cloth(-1.07, 0), cloth(1.07, 0), 0.12, 0.09);
  for (const side of [-1, 1]) {
    const yard = cloth(side, 0);
    const clew = cloth(side, 1);
    spar(peak, yard, 0.05);
    spar([0, 23.3, 0], cloth(0.6 * side, 0), 0.043);
    spar(yard, hull(side < 0 ? 0.05 : 0.65, 1, -side), 0.054);
    spar(clew, hull(side < 0 ? 0.24 : 0.88, 1, -side), 0.065);
    spar(hounds, hull(0.24, 1, side), 0.057);
    spar(hounds, hull(0.35, 1, side), 0.049);
    spar([0, 23.8, 0], hull(0.04, 1, side), 0.045);
  }
  // Small scalloped loops of reefing line along the foot of the sail.
  for (let i = 0; i < 10; i++) {
    const x = i / 5 - 1;
    const loop = cloth(x + 0.1, 1);
    loop[1] -= 0.86;
    spar(cloth(x, 1), loop, 0.034);
    spar(loop, cloth(x + 0.2, 1), 0.034);
  }
  return new Float32Array(vertices);
}

const VERTEX_SHADER = `
  uniform sampler2D u_swell;
  uniform sampler2D u_chop;
  uniform vec4 u_shipRect;
  in vec3 position;
  layout(location = 1) in vec3 material;
  out vec3 v_material;
  out vec3 v_position;

  vec3 displacement(vec2 p) {
    vec3 d = textureLod(u_swell, p / TILES.x, 0.0).xyz + textureLod(u_chop, p / TILES.y, 2.0).xyz;
    d.x += ripples(p).z;
    return d.xyz * vec3(1.0, CHOP, CHOP);
  }

  void main() {
    vec2 p = shipCenter();
    float scale = u_shipPose.z;
    vec2 heading = shipHeading();
    vec2 beam = vec2(-heading.y, heading.x);

    // Fit one rigid frame to the displaced sea under the keel. Average over
    // the hull so short chop can wash over it without tossing the mast about.
    vec3 bow = displacement(p + heading * 6.5 * scale);
    vec3 stern = displacement(p - heading * 6.5 * scale);
    vec3 port = displacement(p + beam * 3.0 * scale);
    vec3 starboard = displacement(p - beam * 3.0 * scale);
    vec3 d = (bow + stern + port + starboard + 2.0 * displacement(p)) / 6.0;
    vec3 forward = normalize(vec3(heading.x, (bow.x - stern.x) / (13.0 * scale), heading.y));
    vec3 across = vec3(beam.x, (port.x - starboard.x) / (10.0 * scale), beam.y);
    vec3 up = normalize(cross(across, forward));
    vec3 origin = vec3(p.x, 0.0, p.y) + d.yxz;
    vec3 local = position;
    vec2 cloth = material.yz;
    // Leave the yard and sheets fixed while the wind fills the cloth.
    float gust = sin(1.3 * u_rippleTime + 3.0 * cloth.x + 2.0 * cloth.y);
    local.xz += vec2(0.96, 0.28) * gust * 0.36 * (1.0 - abs(cloth.y)) * abs(cloth.x);
    vec3 world = origin + mat3(forward, up, cross(forward, up)) * local * scale;
    v_position = world;
    vec4 clip = projectWorld(world);
    vec2 center = u_shipRect.xy * 2.0 + u_shipRect.zw - 1.0;
    clip.xy = (clip.xy - center * clip.w) / u_shipRect.zw;
    gl_Position = clip;
    v_material = material;
  }
`;

const FRAGMENT_SHADER = `
  uniform float u_night;
  in vec3 v_material;
  in vec3 v_position;
  out vec4 color;

  // A small silver device, dyed into the cloth rather than printed on top.
  float device(vec2 p) {
    p = abs(p);
    float d = p.x + p.y;
    float star = min(p.x, p.y) * 3.5 + max(p.x, p.y);
    if (star < 0.51 || d + 2.8 * abs(p.x - p.y) < 0.45) return 1.2;
    if (abs(length(p) - 0.54) < 0.026 || abs(d - 0.95) < 0.028) return 1.0;
    return d < 1.0 || abs(p.x - 1.22) + p.y < 0.21 ? 0.29 : 1.0;
  }

  void main() {
    float light = v_material.x;
    vec2 cloth = v_material.yz;
    if (cloth != vec2(0.0)) {
      // Raking light across the belly, a bright rim and a faint lattice of
      // seams that follows the changing curvature of the woven panels.
      vec3 n = normalize(cross(dFdx(v_position), dFdy(v_position)));
      float rim = pow(1.0 - abs(dot(n, normalize(v_position))), 2.0);
      float edge = max(abs(cloth.x), abs(cloth.y));
      vec2 panels = vec2(cloth.x + cloth.y * 0.56, cloth.x - cloth.y * 0.56) * 5.5;
      vec2 seam = smoothstep(vec2(0.41), vec2(0.5), abs(fract(panels) - 0.5));
      light = 0.8 - 0.13 * n.y - 0.13 * n.x + 0.23 * rim;
      light += 0.042 * sin(36.0 * cloth.x + 1.7 * cloth.y) * edge;
      light -= 0.084 * (seam.x + seam.y) + 0.13 * smoothstep(0.97, 1.0, edge);
      light *= device(vec2(cloth.x * 2.35 + 0.22 * cloth.y, cloth.y * 1.09));
    }
    // Compress the tonal range towards the horizon haze. The sail catches
    // moonlight, but stays inside the same silver scale as the water.
    float day = 0.21 + 0.67 * light;
    float night = 0.06 + 0.43 * light;
    color = vec4(vec3(mix(day, night, u_night)), 1.0);
  }
`;

export function createShip(gl, createProgram, camera) {
  const { program, uniforms } = createProgram(camera + VERTEX_SHADER, FRAGMENT_SHADER);
  const vertices = buildShip();
  const vertexCount = vertices.length / 6;
  const mesh = gl.createVertexArray();
  gl.bindVertexArray(mesh);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  for (let i = 0; i < 2; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, 12 * i);
  }

  // Supersample only a small patch around the ship so the thin rigging
  // survives even when the ocean is running at reduced resolution.
  const size = 768;
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(size)) + 1, gl.RGBA8, size, size);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const depth = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, size, size);
  const framebuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);

  const rect = new Float32Array(4);
  const pose = new Float32Array(4);
  const ship = { texture, rect, pose, draw };

  function draw(water, setSurfaceUniforms) {
    const { width, height } = water;
    const span = Math.max(1, Math.round(height * 0.32));
    const x0 = Math.round(pose[0] * width - span / 2);
    const y0 = Math.round((pose[1] + 0.055) * height - span / 2);
    rect.set([x0 / width, y0 / height, span / width, span / height]);

    // Preserve the actual water depth: waves in front hide the hull, not
    // just everything below an approximate horizontal waterline.
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, framebuffer);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.blitFramebuffer(x0, y0, x0 + span, y0 + span, 0, 0, size, size, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    gl.viewport(0, 0, size, size);
    gl.useProgram(program);
    setSurfaceUniforms(uniforms);
    gl.uniform4fv(uniforms.u_shipRect, rect);
    gl.bindVertexArray(mesh);
    gl.drawArrays(gl.TRIANGLES, 0, vertexCount);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, water.framebuffer);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  return function launch(start) {
    const duration = 16 + 20 * gl.canvas.width / gl.canvas.height;
    return function sail({ width, height }, cameraHeight, time) {
      // Enter from beyond the left edge and recede towards the horizon.
      // Keep time with the swell, including its reduced-motion setting.
      const progress = (time - start) / duration;
      if (progress >= 1) return null;
      const aspect = width / height;
      // The sail projects farther past the mast at wide viewing angles.
      const entry = Math.min(0.16, 0.09 + 0.023 * aspect);
      const x = (-entry + (aspect + entry + 0.13) * progress) / aspect;
      pose[0] = x;
      pose[1] = 0.286 + 0.03 * progress;
      pose[2] = Math.min(cameraHeight, 26) / 19;
      pose[3] = 0.64 - 0.75 * Math.atan((x - 0.5) * aspect / 1.1);
      return ship;
    };
  };
}
