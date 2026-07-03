<script setup>
import { ref, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { getActiveTenant, isDemoMode } from '@/service/api';

const router = useRouter();
const route = useRoute();

const username = localStorage.getItem('salud_username') || 'Profesional de Salud';
const roles = JSON.parse(localStorage.getItem('salud_roles') || '[]');
const activeTenant = ref(getActiveTenant());

const isSuperAdmin = computed(() => {
    return roles.includes('ROLE_SUPER_ADMIN') || username === 'admin_demo';
});

const activeRouteName = computed(() => {
    return route.name;
});

const menuItems = computed(() => {
    const items = [
        { label: 'Panel Principal', icon: 'pi pi-home', path: '/' },
        { label: 'Pacientes', icon: 'pi pi-users', path: '/clinical/patients' },
        { label: 'Historias Clínicas', icon: 'pi pi-folder-open', path: '/clinical/records' },
        { label: 'Horarios Médicos', icon: 'pi pi-calendar-plus', path: '/clinical/schedules' },
        { label: 'Agenda de Citas', icon: 'pi pi-calendar', path: '/clinical/appointments' },
        { label: 'Invitaciones y SMTP', icon: 'pi pi-envelope', path: '/clinical/invitations' }
    ];

    if (isSuperAdmin.value) {
        items.splice(1, 0, { label: 'Gestión de Clínicas', icon: 'pi pi-building', path: '/admin/clinics' });
    }

    return items;
});

const switchClinic = () => {
    localStorage.removeItem('salud_active_tenant');
    router.push('/select-clinic');
};

const handleLogout = () => {
    localStorage.removeItem('salud_token');
    localStorage.removeItem('salud_demo_mode');
    localStorage.removeItem('salud_username');
    localStorage.removeItem('salud_roles');
    localStorage.removeItem('salud_active_tenant');
    router.push('/auth/login');
};

const mobileMenuOpen = ref(false);
const toggleMobileMenu = () => {
    mobileMenuOpen.value = !mobileMenuOpen.value;
};
</script>

<template>
    <div class="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col md:flex-row">
        <!-- Sidebar container (White background with Slate borders) -->
        <aside class="fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-300 md:translate-x-0 md:static" :class="mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'">
            <div>
                <!-- Brand Logo -->
                <div class="p-6 border-b border-slate-200 flex items-center justify-between">
                    <div class="flex items-center gap-3">
                        <div class="w-9 h-9 bg-blue-600/10 border border-blue-500/20 rounded-xl flex items-center justify-center text-blue-600">
                            <i class="pi pi-heart-fill text-lg animate-pulse"></i>
                        </div>
                        <div>
                            <span class="text-slate-800 font-extrabold text-lg tracking-tight">Project Salud</span>
                            <p class="text-[10px] text-blue-650 font-bold uppercase tracking-wider">Ecosistema FHIR</p>
                        </div>
                    </div>
                    <Button icon="pi pi-times" class="p-button-rounded p-button-text text-slate-400 md:hidden" @click="toggleMobileMenu" />
                </div>

                <!-- Selected Clinic Card (Slate-50 background) -->
                <div class="m-4 p-4 rounded-2xl bg-slate-50 border border-slate-200 shadow-sm">
                    <div class="flex items-start justify-between">
                        <div>
                            <span class="text-[10px] text-slate-450 uppercase tracking-widest font-bold">Clínica Activa</span>
                            <h4 class="text-sm font-bold text-slate-850 mt-0.5 line-clamp-1">
                                {{ activeTenant ? activeTenant.name : 'Ninguna' }}
                            </h4>
                            <p class="text-[11px] text-slate-450 font-mono mt-0.5">{{ activeTenant ? activeTenant.id : 'N/A' }}</p>
                        </div>
                        <div class="w-7 h-7 rounded-lg bg-blue-600/10 border border-blue-500/20 text-blue-600 flex items-center justify-center text-xs">
                            <i class="pi pi-building"></i>
                        </div>
                    </div>

                    <!-- Switch Clinic Button -->
                    <Button
                        v-if="isSuperAdmin"
                        label="Cambiar de Clínica"
                        icon="pi pi-sync"
                        class="p-button-text p-button-sm text-blue-600 hover:text-blue-700 font-semibold p-0 mt-3 flex items-center text-xs border-none bg-transparent"
                        @click="switchClinic"
                    />
                </div>

                <!-- Navigation menu (Blue highlights) -->
                <nav class="px-4 py-4 space-y-1">
                    <router-link
                        v-for="item in menuItems"
                        :key="item.path"
                        :to="item.path"
                        @click="mobileMenuOpen = false"
                        class="flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all font-semibold text-sm border border-transparent"
                        :class="route.path === item.path ? 'bg-blue-600/10 text-blue-600 border-blue-500/10 font-extrabold shadow-sm' : 'text-slate-600 hover:text-blue-650 hover:bg-slate-100/60'"
                    >
                        <i :class="[item.icon, route.path === item.path ? 'text-blue-600' : 'text-slate-400']"></i>
                        {{ item.label }}
                    </router-link>
                </nav>
            </div>

            <!-- Sidebar Footer User Session details -->
            <div class="p-4 border-t border-slate-200 bg-slate-50">
                <div class="flex items-center gap-3 p-2 rounded-xl">
                    <Avatar icon="pi pi-user" class="mr-2" size="large" shape="circle" style="background-color: #2563eb; color: #ffffff" />
                    <div class="flex-grow min-w-0">
                        <h5 class="text-xs font-bold text-slate-800 truncate leading-snug">{{ username }}</h5>
                        <span class="text-[10px] text-slate-450 font-bold uppercase tracking-wider block truncate">
                            {{ roles.includes('ROLE_SUPER_ADMIN') ? 'Super Admin' : roles.includes('ROLE_CLINIC_ADMIN') ? 'Admin Clínica' : 'Personal Médico' }}
                        </span>
                    </div>

                    <Button icon="pi pi-power-off" class="p-button-rounded p-button-text p-button-danger text-red-500 hover:bg-red-500/10" @click="handleLogout" v-tooltip.top="'Cerrar Sesión'" />
                </div>
            </div>
        </aside>

        <!-- Mobile sidebar overlay -->
        <div v-if="mobileMenuOpen" class="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs md:hidden" @click="toggleMobileMenu"></div>

        <!-- Main Content Wrapper -->
        <div class="flex-grow flex flex-col min-w-0 bg-slate-50">
            <!-- Top Header -->
            <header class="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-30">
                <div class="flex items-center gap-3">
                    <Button icon="pi pi-bars" class="p-button-text p-button-plain text-slate-600 md:hidden" @click="toggleMobileMenu" />

                    <!-- Page Title -->
                    <div>
                        <h2 class="text-base font-extrabold text-slate-800 capitalize tracking-tight">
                            {{
                                activeRouteName === 'dashboard'
                                    ? 'Panel Principal'
                                    : activeRouteName === 'clinic-management'
                                      ? 'Gestión de Clínicas'
                                      : activeRouteName === 'patients'
                                        ? 'Gestión de Pacientes'
                                        : activeRouteName === 'records'
                                          ? 'Historias Clínicas'
                                          : activeRouteName === 'schedules'
                                            ? 'Horarios Médicos'
                                            : activeRouteName === 'appointments'
                                              ? 'Agenda de Citas'
                                              : activeRouteName === 'send-invitation'
                                                ? 'Enviar Invitaciones'
                                                : activeRouteName === 'clinic-staff'
                                                  ? 'Directorio de Profesionales'
                                                  : activeRouteName === 'smtp-config'
                                                    ? 'Configurar Servidor SMTP'
                                                    : activeRouteName === 'visual-identity'
                                                      ? 'Personalizar Identidad Visual'
                                                      : 'Configuración e Invitaciones'
                            }}
                        </h2>
                    </div>
                </div>

                <div class="flex items-center gap-4">
                    <span v-if="isDemoMode()" class="bg-amber-500/10 text-amber-600 border border-amber-500/30 px-3 py-1 rounded-full text-[11px] font-bold flex items-center gap-1.5">
                        <i class="pi pi-exclamation-triangle text-xs"></i>
                        Modo Demostración
                    </span>
                    <Button
                        label="Cerrar Sesión"
                        icon="pi pi-power-off"
                        class="p-button-outlined p-button-danger p-button-sm font-semibold flex items-center gap-2 border-red-200 text-red-650 hover:bg-red-50"
                        @click="handleLogout"
                    />
                </div>
            </header>

            <!-- Render views here -->
            <main class="p-6 md:p-8 flex-grow">
                <router-view />
            </main>
        </div>
    </div>
</template>

<style scoped>
aside {
    transition: transform 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}
.text-blue-655 {
    color: #1e40af;
}
.text-slate-450 {
    color: #64748b;
}
.text-slate-850 {
    color: #1e293b;
}
</style>
