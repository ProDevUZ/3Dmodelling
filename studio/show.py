from pathlib import Path
import os,sys
home=Path(__file__).resolve().parent
exec(compile((home/'atelier.py').read_text(),str(home/'atelier.py'),'exec'))
print('Room', len(sc.objects),flush=True)
group('08  /  Camera and sunlight')
def camera(name,x,y,z,yaw,pitch,fov):
    cam=bpy.data.cameras.new(name)
    cam.lens=18/math.tan(math.radians(fov/2))
    o=add(name,cam);o.location=V((x,y,z));o.rotation_euler=Euler((pi/2+pitch,0,-yaw))
    cam.clip_start=.032
    return o
sc.camera=camera('17  |  Lounge',3.89,4.241,1.415,-.668,-.149,83)
camera('17  |  Reverse',3.436,.443,1.4,-2.52,-.083,75)
camera('17  |  Entrance',4.075,6.32,1.58,0,-.07,68)
light=bpy.data.lights.new('West light','SUN')
light.energy=10;light.angle=.048;light.color=(1,.855,.666)
sun=add('West light',light)
sun.rotation_euler=Vector((1,-.278,-.646)).to_track_quat('-Z','Y').to_euler()
lamp('North', (1.294,-.626,1.9),80,2.1,(.84,.91,1),(2.11,2.8,1.061))
lamp('West',(-.57,2.25,1.88),126,2.31,(1,.878,.72),(2.625,2.161,1.39))
if os.getenv('EXPORT'):
    exec(compile((home/'export.py').read_text(),str(home/'export.py'),'exec'))
if (home/'street.py').exists():
    exec(compile((home/'street.py').read_text(),str(home/'street.py'),'exec'))
for m in [glow,paper]:
    m.cycles.emission_sampling_method='NONE'
sc.cycles.use_light_tree=False
sc.cycles.sample_clamp_direct=14
sc.cycles.sample_clamp_indirect=2.7
sc.camera.data.dof.use_dof=True
sc.camera.data.dof.focus_distance=3.01
sc.camera.data.dof.aperture_fstop=1.9
sc.cycles.adaptive_threshold=.048
sc.cycles.samples=384
sc.view_settings.exposure=.36
if os.getenv('SAVE'):
    # Start the editable file in the presentation camera. Material color
    # keeps workbench responsive even with the street collection enabled.
    sc.render.resolution_x=1600;sc.render.resolution_y=1056
    sc.render.filepath='//Ayvon-17.png'
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                view=area.spaces.active
                view.overlay.show_overlays=False
                view.shading.color_type='MATERIAL'
                view.shading.show_cavity=True
                view.shading.cavity_type='WORLD'
                view.clip_start=.025
                view.region_3d.view_perspective='CAMERA'
                view.region_3d.view_camera_zoom=8
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(work/'Ayvon-17.blend'),compress=True)
if int(os.getenv('SAMPLES','0')):
    sc.render.resolution_x=int(os.getenv('WIDTH',800))
    sc.render.resolution_y=round(sc.render.resolution_x*.66)
    sc.cycles.samples=int(os.getenv('SAMPLES'))
    sc.render.filepath=str(work/(os.getenv('SHOT','test')+'.png'))
    bpy.ops.render.render(write_still=True)
