#include <jni.h>
extern char *rings_process(const char*,int,int);
extern void rings_free(char*);
JNIEXPORT jstring JNICALL Java_studio_parametric_rings_Studio_run
(JNIEnv* env,jclass clazz,jstring job,jint fd,jboolean stl) {
    const char *input=(*env)->GetStringUTFChars(env,job,NULL);
    if(!input)return NULL;
    char *result=rings_process(input,fd,stl);
    (*env)->ReleaseStringUTFChars(env,job,input);
    jstring value=(*env)->NewStringUTF(env,result);
    rings_free(result);
    return value;
}
