import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { HalfFloatType, Uniform, Vector2, type WebGLRenderer } from 'three'
import {
  BlendFunction, BloomEffect, Effect, EffectAttribute, EffectComposer, EffectPass, RenderPass,
} from 'postprocessing'
import { settings, type Tier } from '../core/quality.ts'
import { session } from '../core/session.ts'
import { shared } from '../core/uniforms.ts'
import { smoothstep } from '../core/math.ts'
import { pose } from '../core/Director.tsx'

/** Lateral colour from the lens. Strongest in the corners and after a clap. */
class Prism extends Effect {
  constructor() {
    super('Prism', /* glsl */ `
      uniform float amount;
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec2 d = uv - 0.5; vec2 o = d * dot(d, d) * amount;
        outputColor = vec4(texture2D(inputBuffer, uv + o).r, inputColor.g, texture2D(inputBuffer, uv - o).b, inputColor.a);
      }`, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map([['amount', new Uniform(0)]]),
    })
  }
}
/** Tone curve, vignette and film grain. */
class Finish extends Effect {
  constructor() {
    super('Finish', /* glsl */ `
      uniform float clock; uniform float dark; uniform vec2 pixels;
      float g(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + clock * 43.1) * 43758.5453); }
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec3 c = inputColor.rgb; vec2 d = (uv - 0.5) * vec2(1.0, 0.86);
        c *= mix(1.0, smoothstep(0.86, 0.22, length(d)), dark);
        // Leaves everything below the shoulder as it was lit, then rolls off
        // towards white. The usual filmic toe would tint the skin.
        float peak = max(c.r, max(c.g, c.b)), shoulder = 0.72;
        if (peak > shoulder) {
          float k = 1.0 - shoulder, top = 1.0 - k * k / (peak + k - shoulder);
          c = mix(c * top / peak, vec3(top), 1.0 - 1.0 / (0.09 * (peak - top) + 1.0));
        }
        float n = g(floor(uv * pixels)) - 0.5;
        c += n * (0.006 + 0.010 * sqrt(clamp(dot(c, vec3(0.333)), 0.0, 1.0)));
        outputColor = vec4(max(c, 0.0), inputColor.a);
      }`, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, Uniform>([['clock', new Uniform(0)], ['dark', new Uniform(0.5)], ['pixels', new Uniform(new Vector2(1, 1))]]),
    })
  }
}

export function Post({ tier }: { tier: Tier }) {
  const { gl, scene, camera, size, viewport } = useThree()
  const quality = settings[tier]
  const chain = useMemo(() => {
    const composer = new EffectComposer(gl as WebGLRenderer, {
      frameBufferType: HalfFloatType,
      multisampling: quality.samples,
      stencilBuffer: false,
    })
    const bloom = new BloomEffect({
      mipmapBlur: true, levels: quality.bloom, intensity: 0.5, radius: 0.6,
      luminanceThreshold: 0.82, luminanceSmoothing: 0.28,
    })
    const prism = new Prism()
    const finish = new Finish()
    composer.addPass(new RenderPass(scene, camera))
    composer.addPass(new EffectPass(camera, prism, bloom, finish))
    return { composer, bloom, prism, finish }
  }, [gl, scene, camera, quality.samples, quality.bloom])
  useEffect(() => () => chain.composer.dispose(), [chain])
  useEffect(() => {
    chain.composer.setSize(size.width, size.height, false)
    ;(chain.finish.uniforms.get('pixels')!.value as Vector2).set(size.width * viewport.dpr, size.height * viewport.dpr)
  }, [chain, size, viewport.dpr])

  useFrame((_, delta) => {
    const { reactor } = session
    const speed = smoothstep(0.42, 0.56, session.progress) * (1 - smoothstep(0.58, 0.74, session.progress))
    // The iris itself gets brighter with a loud voice. Its glow must not follow,
    // or a grey veil would settle over the black of the pupil.
    chain.bloom.intensity =
      0.42 + 0.12 * pose.cosmos + 0.45 * pose.tunnel * (1 - pose.cosmos) + 0.12 * reactor.snap - 0.16 * reactor.loud * (1 - pose.cosmos)
    chain.prism.uniforms.get('amount')!.value = session.calm ? 0.004 : 0.008 + 0.09 * reactor.punch + 0.022 * speed
    chain.finish.uniforms.get('clock')!.value = shared.uTime.value % 10
    chain.finish.uniforms.get('dark')!.value = 0.28 + 0.3 * pose.cosmos
    chain.composer.render(delta)
  }, 1)
  return null
}
