<script setup>
import FloatingConfigurator from '@/components/FloatingConfigurator.vue';
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useToast } from 'primevue/usetoast';
import { apiAuth, setDemoMode } from '@/service/api';

const router = useRouter();
const toast = useToast();

const username = ref('');
const password = ref('');
const loading = ref(false);
const checked = ref(false);

const handleLogin = async () => {
    if (!username.value || !password.value) {
        toast.add({ severity: 'warn', summary: 'Campos incompletos', detail: 'Por favor ingrese usuario y contraseña.', life: 3000 });
        return;
    }

    loading.value = true;
    try {
        setDemoMode(false);
        const response = await apiAuth.post('/auth/login', {
            username: username.value,
            password: password.value
        });

        const data = response.data;
        localStorage.setItem('salud_token', data.token);
        localStorage.setItem('salud_username', data.username);
        localStorage.setItem('salud_roles', JSON.stringify(data.roles));

        toast.add({ severity: 'success', summary: 'Bienvenido', detail: `Sesión iniciada como ${data.username}`, life: 2000 });

        if (data.tenantId) {
            const activeTenant = { id: data.tenantId, name: `Clínica ${data.tenantId.toUpperCase()}` };
            localStorage.setItem('salud_active_tenant', JSON.stringify(activeTenant));
            setTimeout(() => router.push('/'), 1000);
        } else {
            localStorage.removeItem('salud_active_tenant');
            setTimeout(() => router.push('/select-clinic'), 1000);
        }
    } catch (error) {
        console.error('Error login:', error);
        let detail = 'No se pudo conectar con el servicio de autenticación.';
        if (error.response && error.response.status === 403) {
            detail = 'Credenciales inválidas.';
        } else if (error.response && error.response.data && error.response.data.message) {
            detail = error.response.data.message;
        }

        toast.add({
            severity: 'error',
            summary: 'Error de Autenticación',
            detail: detail,
            life: 5000
        });
    } finally {
        loading.value = false;
    }
};

const startDemoMode = () => {
    setDemoMode(true);
    localStorage.removeItem('salud_token');
    localStorage.setItem('salud_username', 'admin_demo');
    localStorage.setItem('salud_roles', JSON.stringify(['ROLE_SUPER_ADMIN']));
    localStorage.removeItem('salud_active_tenant');

    toast.add({ severity: 'info', summary: 'Modo Demo Activo', detail: 'Accediendo con datos simulados de prueba.', life: 3000 });
    setTimeout(() => router.push('/select-clinic'), 1000);
};
</script>

<template>
    <Toast />
    <FloatingConfigurator />

    <div class="bg-gradient-to-tr from-slate-100 via-blue-50 to-slate-200 flex items-center justify-center min-h-screen min-w-[100vw] overflow-hidden px-4">
        <div class="flex flex-col items-center justify-center w-full max-w-md">
            <!-- Medical Card (White & Blue) -->
            <div class="w-full bg-white border border-slate-200/80 p-8 sm:p-12 rounded-3xl shadow-2xl">
                <div class="text-center mb-8">
                    <!-- Blue Cross Icon Container -->
                    <div class="w-16 h-16 bg-blue-600/10 border border-blue-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-md shadow-blue-500/5">
                        <i class="pi pi-heart-fill text-blue-600 text-3xl animate-pulse"></i>
                    </div>
                    <h2 class="text-slate-800 text-3xl font-extrabold tracking-tight">Project Salud</h2>
                    <p class="text-blue-650 text-sm mt-1 font-bold">Software Clínico Multitenant</p>
                </div>

                <form @submit.prevent="handleLogin" class="space-y-6">
                    <div>
                        <label for="username" class="block text-slate-600 text-sm font-semibold mb-2">Usuario</label>
                        <div class="p-inputgroup">
                            <span class="p-inputgroup-addon bg-slate-50 border-slate-300 text-slate-500">
                                <i class="pi pi-user"></i>
                            </span>
                            <InputText
                                id="username"
                                type="text"
                                placeholder="Ej: admin o medico1"
                                class="w-full bg-white border-slate-350 text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                                v-model="username"
                                :disabled="loading"
                            />
                        </div>
                    </div>

                    <div>
                        <label for="password" class="block text-slate-600 text-sm font-semibold mb-2">Contraseña</label>
                        <div class="p-inputgroup">
                            <span class="p-inputgroup-addon bg-slate-50 border-slate-300 text-slate-500">
                                <i class="pi pi-lock"></i>
                            </span>
                            <Password
                                id="password"
                                v-model="password"
                                placeholder="Contraseña"
                                :toggleMask="true"
                                class="w-full"
                                :feedback="false"
                                :disabled="loading"
                                inputClass="w-full bg-white border-slate-350 text-slate-800 placeholder-slate-400 focus:border-blue-500"
                            />
                        </div>
                    </div>

                    <div class="flex items-center justify-between gap-4 text-xs">
                        <div class="flex items-center">
                            <Checkbox v-model="checked" id="rememberme" binary class="mr-2"></Checkbox>
                            <label for="rememberme" class="text-slate-500 cursor-pointer select-none font-medium">Recordarme</label>
                        </div>
                        <a href="#" class="font-bold text-blue-600 hover:text-blue-700 transition-colors">¿Olvidó su contraseña?</a>
                    </div>

                    <Button
                        type="submit"
                        label="Iniciar Sesión"
                        icon="pi pi-sign-in"
                        class="w-full p-button bg-blue-600 hover:bg-blue-700 border-blue-600 text-white mt-2 py-3 font-semibold rounded-xl transition-all shadow-md shadow-blue-500/10"
                        :loading="loading"
                    />
                </form>

                <div class="relative flex py-5 items-center">
                    <div class="flex-grow border-t border-slate-200"></div>
                    <span class="flex-shrink mx-4 text-slate-450 text-xs font-bold uppercase tracking-wider">O también</span>
                    <div class="flex-grow border-t border-slate-200"></div>
                </div>

                <!-- Fallback Button -->
                <Button
                    @click="startDemoMode"
                    label="Ingresar en Modo Demo"
                    icon="pi pi-desktop"
                    class="w-full p-button-outlined p-button-secondary text-slate-600 border-slate-300 hover:bg-slate-50 rounded-xl transition-all font-semibold"
                    :disabled="loading"
                />

                <div class="mt-8 text-center text-xs text-slate-400 font-medium">Prototipo para Gestión Hospitalaria HL7 FHIR</div>
            </div>
        </div>
    </div>
</template>

<style>
/* Forzar estilos limpios en inputs */
.p-inputgroup-addon {
    border-color: #cbd5e1 !important;
}
.p-inputtext {
    border-color: #cbd5e1 !important;
}
.p-inputtext:focus {
    border-color: #2563eb !important;
    box-shadow: 0 0 0 1px #2563eb !important;
}
.text-blue-650 {
    color: #1d4ed8;
}
</style>
