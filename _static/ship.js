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

  const hullEnd = vertices.length / 6;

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
  const sail = vertices.length / 6;
  surface(40, 28, (u, v) => {
    const x = 2 * u - 1;
    return [...cloth(x, v), 1, x, 2 * v - 1];
  });
  const sailEnd = vertices.length / 6;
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
  return { vertices: new Float32Array(vertices), hullEnd, sail, sailEnd };
}

// Light is blocked by the ship itself. Depth maps seen from the light tell
// where: one from the moon, and a small one for each of a set of directions
// spread evenly over the sky, which together give the ambient occlusion.
const SKY_TILES = 6;
const SKY_TILE_SIZE = 192;
const MOON_SIZE = 1024;
const LIGHT_SHADER = `
  const int SKY_DIRECTIONS = ${SKY_TILES * SKY_TILES};

  vec3 skyDirection(int i) {
    float y = (float(i) + 0.5) / float(SKY_DIRECTIONS);
    float angle = 2.39996 * float(i);
    return vec3(sqrt(1.0 - y * y) * vec2(cos(angle), sin(angle)), y).xzy;
  }

  // Orthographic view of the whole ship from a direction in model space.
  vec3 lightView(vec3 local, vec3 light) {
    vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), light));
    vec3 offset = local - vec3(1.0, 11.0, 0.0);
    return vec3(dot(offset, side), dot(offset, cross(light, side)), -dot(offset, light)) / 17.0;
  }
`;

const POSE_SHADER = `
  uniform sampler2D u_swell;
  uniform sampler2D u_chop;
  // How much the waves move the ship, and -1 to mirror it with its sail set
  // on the other side.
  uniform vec2 u_ride;
  in vec3 position;
  layout(location = 1) in vec3 material;

  vec3 displacement(vec2 p) {
    vec3 d = textureLod(u_swell, p / TILES.x, 0.0).xyz + textureLod(u_chop, p / TILES.y, 2.0).xyz;
    d.x += ripples(p).z;
    return d.xyz * vec3(1.0, CHOP, CHOP);
  }

  // Lie deep enough that the keel stays wet in the troughs.
  const float DRAFT = 0.7;

  // Fit one rigid frame to the displaced sea under the keel. Average over
  // the hull so short chop can wash over it without tossing the mast about.
  mat3 shipFrame(out vec3 origin) {
    vec2 p = shipCenter();
    float scale = u_shipPose.z;
    vec2 heading = shipHeading();
    vec2 beam = vec2(-heading.y, heading.x);
    vec3 bow = displacement(p + heading * 6.5 * scale);
    vec3 stern = displacement(p - heading * 6.5 * scale);
    vec3 port = displacement(p + beam * 3.0 * scale);
    vec3 starboard = displacement(p - beam * 3.0 * scale);
    vec3 d = (bow + stern + port + starboard + 2.0 * displacement(p)) / 6.0 * u_ride.x;
    vec3 forward = normalize(vec3(heading.x, u_ride.x * (bow.x - stern.x) / (13.0 * scale), heading.y));
    vec3 across = vec3(beam.x, u_ride.x * (port.x - starboard.x) / (10.0 * scale), beam.y);
    vec3 up = normalize(cross(across, forward));
    origin = vec3(p.x, -DRAFT * scale, p.y) + d.yxz;
    return mat3(forward, up, u_ride.y * cross(forward, up));
  }

  // Leave the yard and sheets fixed while the wind fills the cloth.
  vec3 billow() {
    vec2 cloth = material.yz;
    float gust = sin(1.3 * u_rippleTime + 3.0 * cloth.x + 2.0 * cloth.y);
    vec3 local = position;
    local.xz += vec2(0.96, 0.28) * gust * 0.36 * (1.0 - abs(cloth.y)) * abs(cloth.x);
    return local;
  }
`;

const DEPTH_VERTEX_SHADER = `
  uniform int u_direction; // into the sky, or -1 for the moon

  void main() {
    if (u_direction < 0) {
      vec3 origin;
      vec3 moon = transpose(shipFrame(origin)) * MOON;
      gl_Position = vec4(lightView(billow(), moon), 1.0);
    } else {
      gl_Position = vec4(lightView(position, skyDirection(u_direction)), 1.0);
    }
  }
`;

const VERTEX_SHADER = `
  uniform vec4 u_shipRect;
  uniform float u_mirror;
  out vec3 v_material;
  out vec3 v_position;
  out vec3 v_local;
  out vec3 v_eye;
  out float v_freeboard;
  flat out vec3 v_moon;

  void main() {
    float scale = u_shipPose.z;
    vec3 origin;
    mat3 frame = shipFrame(origin);
    vec3 local = billow();
    v_moon = transpose(frame) * MOON;
    vec3 world = origin + frame * local * scale;
    // Height above the sea right here, in model units, for the wet band
    // along the waterline and to cut the keel out of the reflection.
    float sea = displacement(world.xz).x + shipWake(world.xz, vec2(0.0), vec2(0.0)).height;
    v_freeboard = (world.y - sea) / scale;
    // The reflection is the ship seen by a camera mirrored in the sea.
    vec3 eye = vec3(0.0, u_cameraHeight, 0.0);
    float level = origin.y + DRAFT * scale;
    if (u_mirror > 0.0) {
      eye.y = 2.0 * level - eye.y;
    }
    v_eye = transpose(frame) * (eye - world);
    v_local = local;
    if (u_mirror > 0.0) {
      world.y = 2.0 * level - world.y;
    }
    v_position = world;
    vec4 clip = projectWorld(world);
    vec2 center = u_shipRect.xy * 2.0 + u_shipRect.zw - 1.0;
    clip.xy = (clip.xy - center * clip.w) / u_shipRect.zw;
    gl_Position = clip;
    v_material = material;
  }
`;

// Supersample only a small patch around the ship so the thin rigging
// survives even when the ocean is running at reduced resolution.
const SIZE = 768;

const FRAGMENT_SHADER = `
  uniform float u_night;
  uniform float u_mirror;
  uniform float u_haze;
  uniform vec4 u_shipRect;
  uniform sampler2D u_waterDepth;
  uniform highp sampler2DShadow u_skyDepth;
  uniform highp sampler2DShadow u_moonDepth;
  in vec3 v_material;
  in vec3 v_position;
  in vec3 v_local;
  in vec3 v_eye;
  in float v_freeboard;
  flat in vec3 v_moon;
  out vec4 color;

  // Light from an even sky on the near side of a surface (x) and on its far
  // side (y), where 1 is an open deck. Each lookup starts a little off the
  // surface on the side of the light, so that it does not shade itself.
  vec2 skyLight(vec3 n) {
    vec2 sum = vec2(0.0);
    vec2 open = vec2(0.0);
    for (int i = 0; i < SKY_DIRECTIONS; i++) {
      vec3 light = skyDirection(i);
      float c = dot(n, light);
      vec3 p = lightView(v_local + n * sign(c) * 0.35, light) * 0.5 + 0.5;
      p.xy = (p.xy + vec2(i % ${SKY_TILES}, i / ${SKY_TILES})) / ${SKY_TILES}.0;
      vec2 weight = vec2(max(c, 0.0), max(-c, 0.0));
      open += weight;
      sum += weight * textureLod(u_skyDepth, p, 0.0);
    }
    // The sea throws some light back up at whatever overhangs it, but not
    // into places that are closed off from the outside.
    vec2 sea = 0.25 * (1.0 - vec2(n.y, -n.y)) * sum / max(open, vec2(1e-3));
    return sum * 2.0 / float(SKY_DIRECTIONS) + sea;
  }

  float moonMap(vec3 p, float side) {
    p.x = (p.x + side) * 0.5;
    vec2 texel = 0.75 / vec2(textureSize(u_moonDepth, 0));
    return 0.25 * (textureLod(u_moonDepth, p + vec3(texel, 0.0), 0.0)
      + textureLod(u_moonDepth, p + vec3(-texel, 0.0), 0.0)
      + textureLod(u_moonDepth, p + vec3(texel.x, -texel.y, 0.0), 0.0)
      + textureLod(u_moonDepth, p + vec3(-texel.x, texel.y, 0.0), 0.0));
  }

  // Moonlight on the near side (x) or the far side (y). Hull and rigging
  // block it, while the sail lets some of it through.
  vec2 moonLight(vec3 n) {
    float c = dot(n, v_moon);
    vec3 p = lightView(v_local + n * sign(c) * 0.2, v_moon) * 0.5 + 0.5;
    float lit = moonMap(p, 0.0) * mix(0.3, 1.0, moonMap(p, 1.0));
    return vec2(max(c, 0.0), max(-c, 0.0)) * lit;
  }

  // Antialiased coverage of the area where a distance is negative.
  float inside(float distance) {
    return clamp(0.5 - distance / max(fwidth(distance), 1e-5), 0.0, 1.0);
  }

  // A small silver device, dyed into the cloth rather than printed on top.
  float device(vec2 p) {
    p = abs(p);
    float d = p.x + p.y;
    float star = min(p.x, p.y) * 3.5 + max(p.x, p.y);
    float field = max(inside(d - 1.0), inside(abs(p.x - 1.22) + p.y - 0.21));
    float lines = max(inside(abs(length(p) - 0.54) - 0.026), inside(abs(d - 0.95) - 0.028));
    float rays = max(inside(star - 0.51), inside(d + 2.8 * abs(p.x - p.y) - 0.45));
    return mix(mix(mix(1.0, 0.29, field), 1.0, lines), 1.2, rays);
  }

  // How much of this fragment the waves in front leave visible. The water
  // depth is coarser than the ship, so interpolate how far in front of the
  // water this fragment lies, and antialias where that crosses zero. That
  // traces a smooth edge along each wave instead of the water's texels.
  float unoccluded() {
    vec2 size = vec2(textureSize(u_waterDepth, 0));
    vec2 p = (u_shipRect.xy + gl_FragCoord.xy / ${SIZE}.0 * u_shipRect.zw) * size - 0.5;
    ivec2 i = ivec2(floor(p));
    ivec2 limit = ivec2(size) - 1;
    vec2 f = p - floor(p);
    float a = texelFetch(u_waterDepth, clamp(i, ivec2(0), limit), 0).r;
    float b = texelFetch(u_waterDepth, clamp(i + ivec2(1, 0), ivec2(0), limit), 0).r;
    float c = texelFetch(u_waterDepth, clamp(i + ivec2(0, 1), ivec2(0), limit), 0).r;
    float d = texelFetch(u_waterDepth, clamp(i + ivec2(1, 1), ivec2(0), limit), 0).r;
    float ahead = mix(mix(a, b, f.x), mix(c, d, f.x), f.y) - gl_FragCoord.z;
    return clamp(0.5 + ahead / max(fwidth(ahead), 1e-7), 0.0, 1.0);
  }

  void main() {
    if (u_mirror > 0.0 && v_freeboard < 0.0) discard;
    // The mirror image is drawn before the water, and is not hidden by it.
    float visible = u_mirror > 0.0 ? 1.0 : unoccluded();
    if (visible <= 0.0) discard;
    visible *= 1.0 - u_haze;
    vec2 cloth = v_material.yz;
    // Facet normal in model space, turned towards the eye.
    vec3 n = normalize(cross(dFdx(v_local), dFdy(v_local)));
    n *= dot(n, v_eye) < 0.0 ? -1.0 : 1.0;
    vec2 sky = skyLight(n);
    vec2 moon = moonLight(n);
    float day;
    float night;
    float sheer = 0.0;
    if (cloth == vec2(0.0)) {
      // Wet planking darkens towards the sea.
      float shade = v_material.x * mix(0.55, 1.0, smoothstep(0.0, 1.6, v_freeboard));
      day = shade * (0.2 + 0.95 * sky.x);
      night = shade * (0.1 + 0.6 * sky.x + 1.1 * moon.x);
    } else {
      // A faint lattice of seams follows the curvature of the woven panels.
      float edge = max(abs(cloth.x), abs(cloth.y));
      vec2 panels = vec2(cloth.x + cloth.y * 0.56, cloth.x - cloth.y * 0.56) * 5.5;
      vec2 seam = smoothstep(vec2(0.41), vec2(0.5), abs(fract(panels) - 0.5));
      float seams = seam.x + seam.y + 1.5 * smoothstep(0.97, 1.0, edge);
      float weave = 1.0 + 0.05 * sin(36.0 * cloth.x + 1.7 * cloth.y) * edge;
      float dye = device(vec2(cloth.x * 2.35 + 0.22 * cloth.y, cloth.y * 1.09));
      // Light falling on this side, and light shining through from the
      // other. Seams are double cloth, so they stand out against the light.
      float front = weave * dye * (1.0 - 0.07 * seams);
      float through = weave * dye * (1.0 - 0.28 * seams);
      day = 0.36 * front * sky.x + 0.88 * through * sky.y;
      night = front * (0.2 * sky.x + 0.9 * moon.x) + through * (0.2 * sky.y + 1.15 * moon.y);
      // The weave is open enough for the horizon to show faintly through a
      // single layer of it, less so where it is doubled or dyed.
      sheer = 0.2 * min(dye, 1.0) * (1.0 - 0.5 * min(seams, 1.0));
    }
    // Compress the tonal range towards the horizon haze. The sail catches
    // moonlight, but stays inside the same silver scale as the water.
    day = 0.21 + 0.67 * day;
    night = 0.04 + 0.43 * night;
    float grey = mix(day, night, u_night);
    // The reflection has served its purpose by the time the ship is drawn,
    // which then keeps in blue how much background shines through the cloth.
    color = u_mirror > 0.0
      ? vec4(0.0, grey, 1.0, 0.0)
      : vec4(grey * (1.0 - sheer), 0.0, sheer, 1.0) * visible;
  }
`;

// Takes several frames, so that the sea keeps moving in the meantime. Other
// drawing happens in between, so no GL state survives a wait.
export async function createShip(gl, createProgram, catchUp, camera, projectWater) {
  const [{ program, uniforms }, shadow] = await Promise.all([
    createProgram(camera + LIGHT_SHADER + POSE_SHADER + VERTEX_SHADER, LIGHT_SHADER + FRAGMENT_SHADER),
    createProgram(camera + LIGHT_SHADER + POSE_SHADER + DEPTH_VERTEX_SHADER, 'void main() {}')
  ]);
  await catchUp();
  const { vertices, hullEnd, sail, sailEnd } = buildShip();
  const vertexCount = vertices.length / 6;
  const mesh = gl.createVertexArray();
  gl.bindVertexArray(mesh);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  for (let i = 0; i < 2; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, 12 * i);
  }

  const size = SIZE;
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(size)) + 1, gl.RGBA8, size, size);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const resolved = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, resolved);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  // The rigging is thinner than a pixel, so draw with several samples each.
  const framebuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  for (const [attachment, format] of [[gl.COLOR_ATTACHMENT0, gl.RGBA8], [gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24]]) {
    const buffer = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, format, size, size);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, attachment, gl.RENDERBUFFER, buffer);
  }

  function createDepthMap(width, height) {
    const map = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, map);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, width, height);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    const target = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    return { map, target };
  }

  // The ship is rigid as far as the sky is concerned, so its occlusion maps
  // are drawn once. Spars are too thin to matter here.
  const skyDepth = createDepthMap(SKY_TILES * SKY_TILE_SIZE, SKY_TILES * SKY_TILE_SIZE);
  await catchUp();
  gl.bindFramebuffer(gl.FRAMEBUFFER, skyDepth.target);
  gl.bindVertexArray(mesh);
  gl.useProgram(shadow.program);
  gl.enable(gl.DEPTH_TEST);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  for (let i = 0; i < SKY_TILES * SKY_TILES; i++) {
    gl.viewport(i % SKY_TILES * SKY_TILE_SIZE, Math.floor(i / SKY_TILES) * SKY_TILE_SIZE, SKY_TILE_SIZE, SKY_TILE_SIZE);
    gl.uniform1i(shadow.uniforms.u_direction, i);
    gl.drawArrays(gl.TRIANGLES, 0, hullEnd);
    gl.drawArrays(gl.TRIANGLES, sail, sailEnd - sail);
  }
  // Solid parts on the left, cloth on the right.
  const moonDepth = createDepthMap(2 * MOON_SIZE, MOON_SIZE);

  function drawMoonDepth(setSurfaceUniforms) {
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, moonDepth.target);
    gl.useProgram(shadow.program);
    setSurfaceUniforms(shadow.uniforms);
    gl.uniform2fv(shadow.uniforms.u_ride, ride);
    gl.uniform1i(shadow.uniforms.u_direction, -1);
    gl.bindVertexArray(mesh);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.viewport(0, 0, MOON_SIZE, MOON_SIZE);
    gl.drawArrays(gl.TRIANGLES, 0, sail);
    gl.drawArrays(gl.TRIANGLES, sailEnd, vertexCount - sailEnd);
    gl.viewport(MOON_SIZE, 0, MOON_SIZE, MOON_SIZE);
    gl.drawArrays(gl.TRIANGLES, sail, sailEnd - sail);
  }

  function bindMap(unit, map, location) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, map);
    gl.uniform1i(location, unit);
  }

  // The GPU prepares a program when it first draws with it, which takes a
  // moment. Get that over with now, with a single triangle.
  await catchUp();
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.enable(gl.DEPTH_TEST);
  gl.useProgram(program);
  bindMap(7, skyDepth.map, uniforms.u_skyDepth);
  bindMap(8, moonDepth.map, uniforms.u_moonDepth);
  gl.bindVertexArray(mesh);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  bindMap(7, null, uniforms.u_skyDepth);
  bindMap(8, null, uniforms.u_moonDepth);
  await catchUp();

  const rect = new Float32Array(4);
  const mirrorRect = new Float32Array(4);
  const pose = new Float32Array(4);
  const course = new Float32Array(3);
  const ride = new Float32Array(2);
  let haze = 0;
  let anchor;
  const ship = { texture, rect, mirrorRect, pose, course, reflect, draw };

  // The reflection and then the ship are drawn into the same texture, which
  // covers just the ship, however far away it is. The reflection keeps grey
  // in green and coverage in blue.
  function frame({ width, height }, target, setSurfaceUniforms, side) {
    const metre = 1.1 / anchor.depth;
    const span = 42 * pose[2] * metre;
    const middle = anchor.y + side * 10.5 * pose[2] * metre;
    target.set([anchor.x - span / 2 * height / width, middle - span / 2, span * height / width, span]);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, framebuffer);
    gl.viewport(0, 0, size, size);
    gl.useProgram(program);
    setSurfaceUniforms(uniforms);
    gl.uniform4fv(uniforms.u_shipRect, target);
    gl.uniform2fv(uniforms.u_ride, ride);
    gl.uniform1f(uniforms.u_haze, haze);
    bindMap(7, skyDepth.map, uniforms.u_skyDepth);
    bindMap(8, moonDepth.map, uniforms.u_moonDepth);
    gl.bindVertexArray(mesh);
  }

  function finish(water) {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, framebuffer);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, resolved);
    gl.blitFramebuffer(0, 0, size, size, 0, 0, size, size, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, water.framebuffer);
    gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.generateMipmap(gl.TEXTURE_2D);
    // Leave neither the ship nor a depth map bound while drawing into them.
    for (const unit of [6, 7, 8]) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, null);
    }
  }

  // The ship mirrored in the calm sea, framed as far below the waterline
  // as the ship itself stands above it. The water shader looks it up
  // along each reflected ray.
  function reflect(water, setSurfaceUniforms) {
    // This runs first in each frame, so bring the shadows up to date.
    drawMoonDepth(setSurfaceUniforms);
    frame(water, mirrorRect, setSurfaceUniforms, -1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(uniforms.u_mirror, 1);
    gl.drawArrays(gl.TRIANGLES, 0, vertexCount);
    finish(water);
  }

  function draw(water, setSurfaceUniforms) {
    frame(water, rect, setSurfaceUniforms, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // Waves in front hide the hull, not just everything below an
    // approximate horizontal waterline.
    bindMap(6, water.depth, uniforms.u_waterDepth);
    gl.uniform1f(uniforms.u_mirror, 0);
    gl.drawArrays(gl.TRIANGLES, 0, vertexCount);
    finish(water);
  }

  // Each voyage takes a new course across the view, from either side. Half of
  // them lead far out, so that the ship is small by the time it leaves.
  return function launch(start) {
    const from = Math.random() < 0.5 ? -1 : 1;
    const near = 150 + 50 * Math.random();
    const far = Math.random() < 0.5 ? 900 + 600 * Math.random() : near * (1.3 + 1.7 * Math.random());

    // The course is a straight line from beyond the edge of the view. Narrow
    // screens see everything from farther up and away.
    function chart(aspect, cameraHeight) {
      const zoom = cameraHeight / 16;
      const scale = Math.min(cameraHeight, 26) / 12.7;
      const z0 = near * zoom;
      const z1 = far * zoom;
      const edge = (z) => aspect * z / 2.2 + 20 * scale;
      const x0 = from * edge(z0);
      const x1 = -from * edge(z1);
      return { scale, z0, z1, x0, x1, length: Math.hypot(x1 - x0, z1 - z0) };
    }

    let duration = 0;
    return function sail({ width, height }, cameraHeight, time) {
      const aspect = width / height;
      const { scale, z0, z1, x0, x1, length } = chart(aspect, cameraHeight);
      // Distance grows by the same factor each second, so that the ship gets
      // smaller at a steady rate. It starts out at about 7 metres per second.
      const growth = Math.log(z1 / z0);
      duration ||= Math.min(90, Math.max(25, length / (z1 - z0) * z0 * growth / 7 / Math.sqrt(cameraHeight / 16)));
      // Keep time with the swell, including its reduced-motion setting.
      const progress = (time - start) / duration;
      if (progress >= 1) return null;
      const z = z0 * Math.exp(growth * progress);
      const x = x0 + (x1 - x0) * (z - z0) / (z1 - z0);
      anchor = projectWater(x, z, cameraHeight, aspect);

      course[0] = (x1 - x0) / length;
      course[1] = (z1 - z0) / length;
      // The wake is still in view when the ship has left. Let it settle
      // before both are gone.
      const settled = Math.max(0, (progress - 0.92) / 0.08);
      course[2] = 1 - settled * settled * (3 - 2 * settled);

      pose[0] = x;
      pose[1] = z;
      // In metres the hull is about 26 long, like the larger Viking ships.
      // Much smaller and it would not carry full sail in a sea like this.
      pose[2] = scale;
      // Crossing the view, the ship points a little away from us, which shows
      // more of the sail than its edge.
      pose[3] = Math.atan2(course[1], course[0]) + 0.4 * course[0];

      // Far out the ship covers ground too quickly to follow every wave.
      ride[0] = z0 / z;
      ride[1] = -from;
      haze = 1 - Math.exp(-z / (9000 * cameraHeight / 16));
      return ship;
    };
  };
}
