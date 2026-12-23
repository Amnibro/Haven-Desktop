layout(location = 0) in vec2 v_p;
layout(location = 1) in vec3 v_t;
layout(location = 2) flat in vec4 f_szex;
layout(location = 3) flat in vec4 f_clip;
layout(location = 4) flat in vec4 f_rclip;
layout(location = 5) flat in vec4 f_radii;
layout(location = 6) flat in vec4 f_cradii;
layout(location = 7) flat in vec4 f_c0;
layout(location = 8) flat in vec4 f_param;
layout(location = 9) flat in vec4 f_uv;
layout(location = 10) flat in vec4 f_fx;
layout(location = 11) flat in vec4 f_p0;
layout(location = 12) flat in vec4 f_p1;
layout(location = 13) flat in vec4 f_p2;
layout(location = 14) flat in vec4 f_p3;
layout(set = 2, binding = 0) uniform sampler2D atlas;
layout(set = 2, binding = 1) uniform sampler2D lut;
layout(set = 2, binding = 2) uniform sampler2D image;
layout(location = 0) out vec4 o;
float rbox(vec2 p, vec2 size, vec4 r) {
	vec2 h = size * 0.5;
	vec2 q = p - h;
	float rad = q.x < 0.0 ? (q.y < 0.0 ? r.x : r.w) : (q.y < 0.0 ? r.y : r.z);
	vec2 d = abs(q) - h + rad;
	return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - rad;
}
float cover(float d) { return clamp(0.5 - d, 0.0, 1.0); }
vec2 erf2(vec2 x) {
	vec2 s = sign(x), a = abs(x);
	x = 1.0 + (0.278393 + (0.230389 + 0.078108 * (a * a)) * a) * a;
	x *= x;
	return s - s / (x * x);
}
float shadowx(float x, float y, float sigma, float corner, vec2 h) {
	float delta = min(h.y - corner - abs(y), 0.0);
	float curved = h.x - corner + sqrt(max(0.0, corner * corner - delta * delta));
	vec2 integral = 0.5 + 0.5 * erf2((x + vec2(-curved, curved)) * (sqrt(0.5) / sigma));
	return integral.y - integral.x;
}
float boxshadow(vec2 p, vec2 h, float sigma, float corner) {
	float low = p.y - h.y, high = p.y + h.y;
	float start = clamp(-3.0 * sigma, low, high), stop = clamp(3.0 * sigma, low, high);
	float stepv = (stop - start) / 4.0, y = start + stepv * 0.5, value = 0.0;
	for (int i = 0; i < 4; i++) {
		value += shadowx(p.x, p.y - y, sigma, corner, h) * exp(-(y * y) / (2.0 * sigma * sigma)) / (2.5066283 * sigma) * stepv;
		y += stepv;
	}
	return value;
}
float poly(vec2 p, int n) {
	vec2 v[7] = vec2[7](f_p0.xy, f_p0.zw, f_p1.xy, f_p1.zw, f_p2.xy, f_p2.zw, f_p3.xy);
	float d = dot(p - v[0], p - v[0]), s = 1.0;
	for (int i = 0, j = n - 1; i < n; j = i, i++) {
		vec2 e = v[j] - v[i], w = p - v[i];
		vec2 b = w - e * clamp(dot(w, e) / max(dot(e, e), 1e-6), 0.0, 1.0);
		d = min(d, dot(b, b));
		bvec3 c = bvec3(p.y >= v[i].y, p.y < v[j].y, e.x * w.y > e.y * w.x);
		if (all(c) || all(not(c))) s *= -1.0;
	}
	return s * sqrt(d);
}
vec4 pre(vec4 c) { return vec4(c.rgb * c.a, c.a); }
vec2 along(vec2 p, vec2 size, vec4 r, float bw) {
	float h = bw * 0.5, x0 = h, y0 = h, x1 = size.x - h, y1 = size.y - h, q = 1.5707963;
	vec4 c = max(r - vec4(h), vec4(0.0));
	float l1 = max(y1 - c.w - y0 - c.x, 0.0), a1 = c.x * q, l2 = max(x1 - c.y - x0 - c.x, 0.0), a2 = c.y * q;
	float l3 = max(y1 - c.z - y0 - c.y, 0.0), a3 = c.z * q, l4 = max(x1 - c.z - x0 - c.w, 0.0), a4 = c.w * q;
	float total = l1 + a1 + l2 + a2 + l3 + a3 + l4 + a4, s = 0.0;
	if (p.x < x0 + c.x && p.y < y0 + c.x) { vec2 d = p - vec2(x0 + c.x, y0 + c.x); s = l1 + c.x * atan(-d.y, -d.x); }
	else if (p.x > x1 - c.y && p.y < y0 + c.y) { vec2 d = p - vec2(x1 - c.y, y0 + c.y); s = l1 + a1 + l2 + c.y * atan(d.x, -d.y); }
	else if (p.x > x1 - c.z && p.y > y1 - c.z) { vec2 d = p - vec2(x1 - c.z, y1 - c.z); s = l1 + a1 + l2 + a2 + l3 + c.z * atan(d.y, d.x); }
	else if (p.x < x0 + c.w && p.y > y1 - c.w) { vec2 d = p - vec2(x0 + c.w, y1 - c.w); s = l1 + a1 + l2 + a2 + l3 + a3 + l4 + c.w * atan(-d.x, d.y); }
	else {
		float dl = abs(p.x - x0), dt = abs(p.y - y0), dr = abs(p.x - x1), db = abs(p.y - y1), m = min(min(dl, dt), min(dr, db));
		s = m == dl ? y1 - c.w - p.y : (m == dt ? l1 + a1 + p.x - x0 - c.x : (m == dr ? l1 + a1 + l2 + a2 + p.y - y0 - c.y : l1 + a1 + l2 + a2 + l3 + a3 + x1 - c.z - p.x));
	}
	return vec2(s, total);
}
float dashes(vec2 p, vec2 size, vec4 r, float bw, int side) {
	float dash = bw * (bw >= 3.0 ? 2.0 : 3.0), gap = bw * (bw >= 3.0 ? 1.0 : 2.0);
	bool closed = r.x + r.y + r.z + r.w > 0.0;
	vec2 st = closed ? along(p, size, r, bw) : ((side == 1 || side == 4) ? vec2(p.x, size.x) : vec2(p.y, size.y));
	float extra = closed ? 0.0 : gap, n0 = floor((st.y + extra) / (dash + gap)), n1 = n0 + 1.0;
	float g0 = (st.y - n0 * dash) / max(closed ? n0 : n0 - 1.0, 1.0), g1 = (st.y - n1 * dash) / max(closed ? n1 : n1 - 1.0, 1.0);
	float best = (g1 <= 0.0 || abs(g0 - gap) < abs(g1 - gap)) ? g0 : g1;
	float pos = mod(st.x, dash + max(best, 0.0));
	float d = pos < dash ? min(pos, dash - pos) : -min(pos - dash, dash + max(best, 0.0) - pos);
	return clamp(d + 0.5, 0.0, 1.0);
}
void main() {
	int kind = int(f_szex.z + 0.5);
	int flags = int(f_szex.w + 0.5);
	vec2 size = f_szex.xy, v_s = v_t.xy / v_t.z;
	float clip = clamp(v_s.x - f_clip.x + 0.5, 0.0, 1.0) * clamp(v_s.y - f_clip.y + 0.5, 0.0, 1.0) * clamp(f_clip.z - v_s.x + 0.5, 0.0, 1.0) * clamp(f_clip.w - v_s.y + 0.5, 0.0, 1.0);
	if (max(max(f_cradii.x, f_cradii.y), max(f_cradii.z, f_cradii.w)) > 0.0) clip *= cover(rbox(v_s - f_rclip.xy, f_rclip.zw - f_rclip.xy, f_cradii));
	if (f_p3.z > 0.5) clip *= cover(poly(v_s, int(f_p3.z + 0.5)));
	if (clip <= 0.0) discard;
	vec4 c = vec4(0.0);
	if (kind == 0) {
		c = pre(f_c0) * cover(rbox(v_p, size, f_radii));
	} else if (kind == 1) {
		float t = f_param.x, r = f_param.y, b = f_param.z, l = f_param.w;
		float outer = cover(rbox(v_p, size, f_radii));
		vec2 isize = size - vec2(l + r, t + b);
		vec4 ir = max(f_radii - vec4(max(l, t), max(r, t), max(r, b), max(l, b)), vec4(0.0));
		float inner = (isize.x > 0.0 && isize.y > 0.0) ? cover(rbox(v_p - vec2(l, t), isize, ir)) : 0.0;
		float dt = t > 0.0 ? v_p.y / t : 1e9;
		float dr = r > 0.0 ? (size.x - v_p.x) / r : 1e9;
		float db = b > 0.0 ? (size.y - v_p.y) / b : 1e9;
		float dl = l > 0.0 ? v_p.x / l : 1e9;
		float m = min(min(dt, dr), min(db, dl));
		int side = m == dt ? 1 : (m == dr ? 2 : (m == db ? 4 : 8));
		float a = clamp(outer - inner, 0.0, 1.0);
		if ((flags & side) == 0) a = 0.0;
		if ((flags & 16) != 0) a *= dashes(v_p, size, f_radii, max(max(t, r), max(b, l)), side);
		c = pre(f_c0) * a;
	} else if (kind == 2 || kind == 3) {
		float t = kind == 2 ? dot(v_p - size * 0.5, f_param.xy) / max(f_param.z, 0.001) + 0.5 : length((v_p - f_param.xy) / max(f_param.zw, vec2(0.001)));
		t = (flags & 1) != 0 ? fract(t / max(f_param.w, 0.0001)) : clamp(t, 0.0, 1.0);
		c = texture(lut, vec2(t * (255.0 / 256.0) + 0.5 / 256.0, f_uv.y)) * cover(rbox(v_p, size, f_radii)) * f_c0.a;
	} else if (kind == 4) {
		vec2 eorg = f_uv.xy, esize = f_uv.zw;
		float sigma = f_param.z, spread = f_param.w;
		vec2 sorg = eorg + f_param.xy - vec2(spread), ssize = esize + vec2(2.0 * spread);
		float corner = f_radii.x > 0.0 ? max(f_radii.x + spread, 0.0) : 0.0;
		float v = sigma < 0.5 ? cover(rbox(v_p - sorg, ssize, vec4(corner))) : boxshadow(v_p - sorg - ssize * 0.5, ssize * 0.5, sigma, min(corner, min(ssize.x, ssize.y) * 0.5));
		v *= 1.0 - cover(rbox(v_p - eorg, esize, f_radii));
		c = pre(f_c0) * clamp(v, 0.0, 1.0);
	} else if (kind == 5) {
		float sigma = f_param.z, spread = f_param.w;
		vec2 horg = f_param.xy + vec2(spread), hsize = max(size - vec2(2.0 * spread), vec2(0.0));
		float corner = max(f_radii.x - spread, 0.0);
		float hole = sigma < 0.5 ? cover(rbox(v_p - horg, hsize, vec4(corner))) : boxshadow(v_p - horg - hsize * 0.5, hsize * 0.5, sigma, min(corner, min(hsize.x, hsize.y) * 0.5));
		c = pre(f_c0) * clamp(1.0 - hole, 0.0, 1.0) * cover(rbox(v_p, size, f_radii));
	} else if (kind == 7) {
		if (v_p.x < 0.0 || v_p.y < 0.0 || v_p.x > size.x || v_p.y > size.y) discard;
		vec4 t = texture(atlas, mix(f_uv.xy, f_uv.zw, v_p / size));
		if ((flags & 1) != 0) c = t * f_c0.a;
		else {
			float a = t.a;
			float lum = dot(f_c0.rgb, vec3(0.2126, 0.7152, 0.0722));
			a = pow(a, mix(1.15, 0.85, lum));
			if ((flags & 2) != 0) a += clamp((lum - 0.2) * 2.4, 0.1, 1.0) * a * (1.0 - a);
			c = pre(f_c0) * a;
		}
	} else if (kind == 8) {
		vec2 uv = mix(f_uv.xy, f_uv.zw, v_p / size);
		if ((flags & 1) != 0) uv = fract(uv);
		float inside = (uv.x >= 0.0 && uv.y >= 0.0 && uv.x <= 1.0 && uv.y <= 1.0) ? 1.0 : 0.0;
		c = texture(image, uv) * inside * cover(rbox(v_p - f_param.xy, f_param.zw, f_radii)) * f_c0.a;
	} else if (kind == 10) {
		vec2 uv = mix(f_uv.xy, f_uv.zw, v_p / size);
		vec2 step = f_param.xy;
		if ((flags & 1) != 0) c = 0.25 * (texture(image, uv - step) + texture(image, uv + step) + texture(image, uv + vec2(step.x, -step.y)) + texture(image, uv + vec2(-step.x, step.y)));
		else {
			float sigma = max(f_param.z, 0.5);
			int r = int(ceil(sigma * 3.0));
			vec4 sum = texture(image, uv);
			float total = 1.0;
			for (int i = 1; i <= r; i++) {
				float w = exp(-0.5 * float(i * i) / (sigma * sigma));
				sum += w * (texture(image, uv + step * float(i)) + texture(image, uv - step * float(i)));
				total += 2.0 * w;
			}
			c = sum / total;
		}
	} else if (kind == 9) {
		vec2 q = v_p - size * 0.5;
		float d = length(q) - min(size.x, size.y) * 0.5;
		c = pre(f_c0) * cover(d);
	}
	c.rgb *= f_fx.x;
	if (f_fx.y != 0.0) c.rgb = mix(c.rgb, vec3(dot(c.rgb, vec3(0.2126, 0.7152, 0.0722))), f_fx.y);
	o = c * f_fx.z * clip;
}
