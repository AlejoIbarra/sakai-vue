<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useToast } from 'primevue/usetoast';
import { getActiveTenant } from '@/service/api';

const router = useRouter();
const toast = useToast();
const activeTenant = ref(getActiveTenant());

const smtpConfig = ref({
    mode: 'SYSTEM', // 'SYSTEM' (Google preconfigurado) o 'CUSTOM' (SMTP propio de la clínica)
    host: 'smtp.mailtrap.io',
    port: '2525',
    username: 'salud_provider',
    password: '••••••••••••',
    sender: 'invitaciones@salud.com',
    useTls: true
});

const saveSmtp = () => {
    localStorage.setItem('salud_smtp_config', JSON.stringify(smtpConfig.value));
    toast.add({
        severity: 'success',
        summary: 'Configuración Guardada',
        detail: 'Los parámetros del servidor SMTP han sido guardados.',
        life: 3000
    });
    setTimeout(() => {
        router.push('/clinical/invitations');
    }, 1000);
};

onMounted(() => {
    const localSmtp = localStorage.getItem('salud_smtp_config');
    if (localSmtp) {
        try {
            const parsed = JSON.parse(localSmtp);
            if (!parsed.mode) parsed.mode = 'SYSTEM';
            smtpConfig.value = parsed;
        } catch (e) {
            console.error('Error parsing SMTP config', e);
        }
    }
});
</script>

<template>
    <Toast />

    <div class="grid grid-cols-12 gap-6">
        <!-- Back and Header -->
        <div class="col-span-12 flex items-center gap-3 mb-2">
            <Button icon="pi pi-arrow-left" class="p-button-outlined p-button-secondary rounded-xl text-slate-600 border-slate-300" @click="router.push('/clinical/invitations')" />
            <div>
                <h3 class="text-lg font-extrabold text-slate-800 m-0">Configuración del Servidor de Correo (SMTP)</h3>
                <p class="text-xs text-slate-450 mt-0.5">Defina las credenciales de envío para las invitaciones de la sede: {{ activeTenant ? activeTenant.name : 'Sede Demo' }}</p>
            </div>
        </div>

        <div class="col-span-12">
            <div class="max-w-2xl bg-white border border-slate-200 p-6 sm:p-8 rounded-3xl shadow-sm space-y-6">
                <!-- Método de Envío -->
                <div class="field">
                    <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">Método de Envío</label>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div
                            @click="smtpConfig.mode = 'SYSTEM'"
                            class="flex items-start bg-slate-50 p-4 rounded-xl border cursor-pointer transition-all hover:bg-slate-100/50"
                            :class="smtpConfig.mode === 'SYSTEM' ? 'border-blue-500 ring-1 ring-blue-500 bg-blue-500/5' : 'border-slate-200'"
                        >
                            <RadioButton id="mode-system" name="smtp-mode" value="SYSTEM" v-model="smtpConfig.mode" class="mr-3 mt-0.5" />
                            <div>
                                <label for="mode-system" class="cursor-pointer text-slate-805 font-bold text-xs">Servidor Central (Project Salud)</label>
                                <p class="text-[10px] text-slate-400 mt-1 leading-normal">Usa nuestra cuenta central de Google Mail preconfigurada en el backend central.</p>
                            </div>
                        </div>
                        <div
                            @click="smtpConfig.mode = 'CUSTOM'"
                            class="flex items-start bg-slate-50 p-4 rounded-xl border cursor-pointer transition-all hover:bg-slate-100/50"
                            :class="smtpConfig.mode === 'CUSTOM' ? 'border-blue-500 ring-1 ring-blue-500 bg-blue-500/5' : 'border-slate-200'"
                        >
                            <RadioButton id="mode-custom" name="smtp-mode" value="CUSTOM" v-model="smtpConfig.mode" class="mr-3 mt-0.5" />
                            <div>
                                <label for="mode-custom" class="cursor-pointer text-slate-805 font-bold text-xs">Servidor SMTP de la Sede</label>
                                <p class="text-[10px] text-slate-400 mt-1 leading-normal">Permite a la institución configurar sus propios parámetros SMTP institucionales.</p>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Formulario condicional según el modo -->
                <div v-if="smtpConfig.mode === 'SYSTEM'" class="bg-blue-500/10 border border-blue-500/20 text-blue-700 p-5 rounded-2xl flex items-start gap-4">
                    <div class="w-10 h-10 rounded-xl bg-blue-500/15 flex items-center justify-center text-blue-500 shrink-0">
                        <i class="pi pi-google text-xl"></i>
                    </div>
                    <div class="space-y-2">
                        <h5 class="font-bold text-xs text-slate-850 m-0">Google SMTP Central (Preconfigurado)</h5>
                        <p class="text-[11px] text-slate-655 leading-relaxed">
                            Las invitaciones se enviarán utilizando las credenciales de Google Mail del sistema central. Esta configuración incluye la dirección y la contraseña de aplicación encriptada que se comunica de forma directa y
                            segura desde el backend (`auth-service`).
                        </p>
                        <div class="pt-2 text-[10px] font-mono text-slate-500 space-y-0.5">
                            <div>Servidor Host: <strong class="text-slate-700">smtp.gmail.com</strong></div>
                            <div>Método: <strong class="text-slate-700">App Passwords (Seguridad Google)</strong></div>
                            <div>Estado: <span class="bg-green-100 text-green-700 px-1.5 py-0.5 rounded font-bold uppercase text-[9px]">Listo para Usar</span></div>
                        </div>
                    </div>
                </div>

                <div v-else class="space-y-4 border-t border-slate-100 pt-4">
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div class="field sm:col-span-2">
                            <label for="smtp-host" class="block text-xs font-semibold mb-1 text-slate-600">Servidor Host SMTP</label>
                            <InputText id="smtp-host" v-model="smtpConfig.host" class="bg-white text-slate-800 border-slate-300 w-full px-3 py-2 border rounded-xl text-xs" />
                        </div>
                        <div class="field">
                            <label for="smtp-port" class="block text-xs font-semibold mb-1 text-slate-600">Puerto</label>
                            <InputText id="smtp-port" v-model="smtpConfig.port" class="bg-white text-slate-800 border-slate-300 w-full px-3 py-2 border rounded-xl text-xs" />
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div class="field">
                            <label for="smtp-username" class="block text-xs font-semibold mb-1 text-slate-600">Usuario de Autenticación</label>
                            <InputText id="smtp-username" v-model="smtpConfig.username" class="bg-white text-slate-800 border-slate-300 w-full px-3 py-2 border rounded-xl text-xs" />
                        </div>
                        <div class="field">
                            <label for="smtp-password" class="block text-xs font-semibold mb-1 text-slate-600">Contraseña / Token</label>
                            <Password id="smtp-password" v-model="smtpConfig.password" type="password" :feedback="false" :toggleMask="true" inputClass="w-full bg-white text-slate-800 border-slate-300 text-xs px-3 py-2" />
                        </div>
                    </div>

                    <div class="field">
                        <label for="smtp-sender" class="block text-xs font-semibold mb-1 text-slate-600">Dirección de Correo Remitente (Sender Email)</label>
                        <InputText id="smtp-sender" type="email" v-model="smtpConfig.sender" class="bg-white text-slate-800 border-slate-300 w-full px-3 py-2 border rounded-xl text-xs" />
                    </div>

                    <div class="field flex items-center p-3 bg-slate-50 border border-slate-200 rounded-xl">
                        <Checkbox id="smtp-tls" v-model="smtpConfig.useTls" binary class="mr-2" />
                        <label for="smtp-tls" class="text-xs text-slate-700 font-semibold cursor-pointer">Usar cifrado seguro (TLS/SSL)</label>
                    </div>
                </div>

                <div class="flex justify-end pt-3 gap-3">
                    <Button label="Cancelar" icon="pi pi-times" class="p-button-text p-button-secondary text-slate-500 hover:text-slate-700 text-xs" @click="router.push('/clinical/invitations')" />
                    <Button @click="saveSmtp" type="button" label="Guardar Configuración" icon="pi pi-check" class="p-button bg-blue-600 hover:bg-blue-700 border-blue-600 text-white font-semibold px-5 rounded-xl shadow-sm text-xs" />
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.text-slate-805 {
    color: #1e293b;
}
.text-slate-655 {
    color: #475569;
}
.text-slate-450 {
    color: #64748b;
}
</style>
