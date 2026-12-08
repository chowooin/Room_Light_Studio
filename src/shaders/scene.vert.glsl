#version 300 es
precision highp float;
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aNormal;
uniform mat4 uModel;
uniform mat4 uView;
uniform mat4 uProjection;
out vec3 vWorld;
out vec3 vNormal;
out vec3 vLocal;
void main(){
 vec4 world=uModel*vec4(aPosition,1.0);
 vWorld=world.xyz;vLocal=aPosition;
 vNormal=normalize(mat3(transpose(inverse(uModel)))*aNormal);
 gl_Position=uProjection*uView*world;
}
