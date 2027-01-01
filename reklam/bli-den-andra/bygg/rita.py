# Draws pictures of the scene that is built: sheet <from> <to> <step> <scale> <samples> <folder> [blur] [part n m]
import bpy, os, time
def draw(A):
    s = bpy.context.scene; r = s.render; f0, f1, step, scale, samples = (int(x) for x in A[1:6]); out = A[6]; os.makedirs(out, exist_ok=True); r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 1920, scale; r.film_transparent = True; c = s.cycles; c.samples = samples; c.use_adaptive_sampling = samples > 30; c.adaptive_threshold = .015; c.use_denoising = True; c.denoiser = 'OPTIX'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.max_bounces = 4; c.transparent_max_bounces = 24; c.caustics_reflective = c.caustics_refractive = False; r.use_persistent_data = True; i = r.image_settings; i.file_format = 'PNG'; i.color_mode = 'RGBA'; i.compression = 15; s.view_settings.view_transform = 'Khronos PBR Neutral'; s.view_settings.look = 'None'
    if 'blur' in A: r.use_motion_blur = True; r.motion_blur_shutter = .5; r.motion_blur_position = 'CENTER'
    fs = list(range(f0, f1 + 1, step)); n, m = (int(A[A.index('part') + 1]), int(A[A.index('part') + 2])) if 'part' in A else (0, 1); fs = fs[n::m]; t0 = time.time(); k = 0
    for f in fs:
        to = f'{out}/{f:04d}.png'
        if 'skip' in A and os.path.exists(to) and os.path.getsize(to) > 2000: continue
        s.frame_set(f); r.filepath = to; bpy.ops.render.render(write_still=True); k += 1
    print('drawn', k, 'in', round(time.time() - t0, 1))
