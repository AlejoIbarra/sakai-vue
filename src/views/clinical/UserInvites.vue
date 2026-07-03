<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { getActiveTenant } from '@/service/api';

const router = useRouter();
const activeTenant = ref(getActiveTenant());
const clinicId = activeTenant.value ? activeTenant.value.id : 'demo';

const stats = ref({
    totalStaff: 0,
    pendingInvites: 0,
    smtpMode: 'Google Central',
    logoSedeStatus: 'No Configurado'
});

const defaultMockStaff = [
    { id: 'dr-perez', clinicId: 'clinica-sabana' },
    { id: 'dra-bermudez', clinicId: 'clinica-sabana' },
    { id: 'enfermero-andres', clinicId: 'clinica-sabana' },
    { id: 'dr-lopez', clinicId: 'hospital-sanjose' },
    { id: 'dra-restrepo', clinicId: 'hospital-sanjose' },
    { id: 'enfermera-clara', clinicId: 'hospital-sanjose' },
    { id: 'dra-martinez', clinicId: 'clinica-country' },
    { id: 'dr-soto', clinicId: 'clinica-country' },
    { id: 'dr-mendoza', clinicId: 'clinica-country' },
    { id: 'enfermero-vega', clinicId: 'clinica-country' },
    { id: 'dr-guzman', clinicId: 'clinica-remedios' },
    { id: 'enfermera-ortiz', clinicId: 'clinica-remedios' }
];

const loadStats = () => {
    // 1. Calcular profesionales
    const baseStaff = defaultMockStaff.filter(s => s.clinicId === clinicId);
    const disabledKey = `salud_disabled_staff_${clinicId}`;
    const disabledRaw = localStorage.getItem(disabledKey);
    const disabledIds = disabledRaw ? JSON.parse(disabledRaw) : [];
    
    let count = baseStaff.filter(s => !disabledIds.includes(s.id)).length;
    
    // Sumar RBAC users activos
    const rbacRaw = localStorage.getItem('salud_rbac_users');
    if (rbacRaw) {
        try {
            const rbacUsers = JSON.parse(rbacRaw);
            rbacUsers.forEach(u => {
                if (u.allowedIPS && u.allowedIPS.includes(clinicId) && u.active && (u.role === 'ROLE_DOCTOR' || u.role === 'ROLE_NURSE')) {
                    count++;
                }
            });
        } catch (e) {}
    }
    
    // Sumar invitaciones aceptadas
    const invitesRaw = localStorage.getItem('salud_invitations');
    let pendingCount = 0;
    if (invitesRaw) {
        try {
            const invites = JSON.parse(invitesRaw);
            invites.forEach(inv => {
                const inviteClinicId = inv.clinicId || clinicId;
                if (inviteClinicId === clinicId) {
                    if (inv.status === 'ACEPTADO') {
                        count++;
                    } else if (inv.status === 'PENDIENTE') {
                        pendingCount++;
                    }
                }
            });
        } catch (e) {}
    } else {
        // Mock default values
        pendingCount = 1; // dra.helena@email.com
    }
    
    stats.value.totalStaff = count === 0 ? 2 : count;
    stats.value.pendingInvites = pendingCount;
    
    // 2. SMTP mode
    const localSmtp = localStorage.getItem('salud_smtp_config');
    if (localSmtp) {
        try {
            const smtp = JSON.parse(localSmtp);
            stats.value.smtpMode = smtp.mode === 'SYSTEM' ? 'Google Central' : 'SMTP Clínico';
        } catch (e) {}
    }
    
    // 3. Logo status
    const logo = localStorage.getItem(`salud_logo_clinic_${clinicId}`);
    stats.value.logoSedeStatus = logo ? 'Cargado' : 'No Configurado';
};

const navigateToOption = (routePath) => {
    router.push(routePath);
};

onMounted(() => {
    loadStats();
});
</script>

<template>
    <div class="grid grid-cols-12 gap-6">
        <!-- Info Banner -->
        <div class="col-span-12">
            <div class="bg-blue-600/10 border border-blue-500/20 text-blue-700 p-5 rounded-2xl flex items-start gap-4 shadow-sm">
                <div class="w-10 h-10 rounded-xl bg-blue-500/15 flex items-center justify-center text-blue-600 shrink-0">
                    <i class="pi pi-shield text-xl animate-pulse"></i>
                </div>
                <div>
                    <h4 class="font-bold text-sm text-slate-800">Panel de Control de Sede & Invitaciones</h4>
                    <p class="text-xs text-slate-500 mt-1 leading-relaxed">
                        Administre la comunicación saliente, los accesos y la identidad visual para la IPS activa: **{{ activeTenant ? activeTenant.name : 'Sede Demo' }}**. Envíe invitaciones por correo electrónico, configure el servidor SMTP propio de la institución y actualice los membretes de impresión clínica.
                    </p>
                </div>
            </div>
        </div>

        <!-- Custom Grid Menu (UI/UX Premium Settings Cards) -->
        <div class="col-span-12">
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-2">
                <!-- Card 1: Enviar Invitaciones -->
                <div
                    @click="navigateToOption('/clinical/invitations/send')"
                    class="group flex flex-col justify-between p-6 rounded-3xl border border-slate-200 bg-white hover:border-blue-500 hover:shadow-md transition-all cursor-pointer h-48"
                >
                    <div class="w-12 h-12 rounded-2xl flex items-center justify-center bg-blue-600/10 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors shrink-0">
                        <i class="pi pi-envelope text-xl"></i>
                    </div>
                    <div>
                        <strong class="text-slate-800 text-sm font-extrabold block mt-4">Enviar Invitaciones</strong>
                        <p class="text-[11px] text-slate-400 mt-1 leading-relaxed">Registre y envíe invitaciones para vincular nuevos médicos o enfermeros.</p>
                    </div>
                </div>

                <!-- Card 2: Directorio de Profesionales -->
                <div
                    @click="navigateToOption('/clinical/invitations/staff')"
                    class="group flex flex-col justify-between p-6 rounded-3xl border border-slate-200 bg-white hover:border-blue-500 hover:shadow-md transition-all cursor-pointer h-48"
                >
                    <div class="w-12 h-12 rounded-2xl flex items-center justify-center bg-blue-600/10 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors shrink-0">
                        <i class="pi pi-users text-xl"></i>
                    </div>
                    <div>
                        <strong class="text-slate-800 text-sm font-extrabold block mt-4">Directorio Clínico</strong>
                        <p class="text-[11px] text-slate-400 mt-1 leading-relaxed">Maneje el estado activo/inactivo (deshabilitar/habilitar) de los profesionales de la sede.</p>
                    </div>
                </div>

                <!-- Card 3: Configurar SMTP -->
                <div
                    @click="navigateToOption('/clinical/invitations/smtp')"
                    class="group flex flex-col justify-between p-6 rounded-3xl border border-slate-200 bg-white hover:border-blue-500 hover:shadow-md transition-all cursor-pointer h-48"
                >
                    <div class="w-12 h-12 rounded-2xl flex items-center justify-center bg-blue-600/10 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors shrink-0">
                        <i class="pi pi-cog text-xl"></i>
                    </div>
                    <div>
                        <strong class="text-slate-800 text-sm font-extrabold block mt-4">Configurar SMTP</strong>
                        <p class="text-[11px] text-slate-400 mt-1 leading-relaxed">Ajuste los parámetros del servidor de correo institucional o use la cuenta central.</p>
                    </div>
                </div>

                <!-- Card 4: Identidad Visual -->
                <div
                    @click="navigateToOption('/clinical/invitations/visual')"
                    class="group flex flex-col justify-between p-6 rounded-3xl border border-slate-200 bg-white hover:border-blue-500 hover:shadow-md transition-all cursor-pointer h-48"
                >
                    <div class="w-12 h-12 rounded-2xl flex items-center justify-center bg-blue-600/10 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors shrink-0">
                        <i class="pi pi-palette text-xl"></i>
                    </div>
                    <div>
                        <strong class="text-slate-800 text-sm font-extrabold block mt-4">Identidad Visual</strong>
                        <p class="text-[11px] text-slate-400 mt-1 leading-relaxed">Cargue y modifique los logotipos de la Sede y de la EPS para membretes PDF.</p>
                    </div>
                </div>
            </div>
        </div>

        <!-- Key stats dashboard -->
        <div class="col-span-12 mt-2">
            <div class="bg-white border border-slate-200 p-6 rounded-3xl shadow-sm">
                <h4 class="font-extrabold text-slate-800 text-sm mb-4">Estado de Configuración de la Sede</h4>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div class="p-4 rounded-2xl bg-slate-50 border border-slate-150">
                        <span class="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Sede Activa</span>
                        <strong class="text-sm font-extrabold text-slate-700 block mt-1 truncate">{{ activeTenant ? activeTenant.name : 'Sede Demo' }}</strong>
                    </div>
                    <div class="p-4 rounded-2xl bg-slate-50 border border-slate-150">
                        <span class="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Total de Personal</span>
                        <strong class="text-lg font-extrabold text-blue-600 block mt-1">{{ stats.totalStaff }} Profesionales</strong>
                    </div>
                    <div class="p-4 rounded-2xl bg-slate-50 border border-slate-150">
                        <span class="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Invitaciones Pendientes</span>
                        <strong class="text-lg font-extrabold text-amber-600 block mt-1">{{ stats.pendingInvites }} Correos</strong>
                    </div>
                    <div class="p-4 rounded-2xl bg-slate-50 border border-slate-150">
                        <span class="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Servidor de Correo</span>
                        <strong class="text-sm font-extrabold text-slate-700 block mt-1">{{ stats.smtpMode }}</strong>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.text-slate-450 {
    color: #64748b;
}
.border-slate-150 {
    border-color: #f1f5f9;
}
</style>
