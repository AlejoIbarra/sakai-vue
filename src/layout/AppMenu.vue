<script setup>
import { ref } from 'vue';
import AppMenuItem from './AppMenuItem.vue';

const model = ref([
    {
        label: 'Administración Global',
        items: [
            { label: 'Dashboard', icon: 'pi pi-fw pi-home', to: '/' },
            { label: 'Gestión de Clínicas', icon: 'pi pi-fw pi-building', to: '/admin/clinics' },
            { label: 'Usuarios y Permisos', icon: 'pi pi-fw pi-shield', to: '/admin/users' }
        ]
    },
    {
        label: 'Módulo Clínico',
        items: [
            { label: 'Pacientes', icon: 'pi pi-fw pi-users', to: '/clinical/patients' },
            { label: 'Historias Clínicas', icon: 'pi pi-fw pi-copy', to: '/clinical/records' },
            { label: 'Horarios del Personal', icon: 'pi pi-fw pi-calendar', to: '/clinical/schedules' },
            { label: 'Control de Citas', icon: 'pi pi-fw pi-calendar-times', to: '/clinical/appointments' },
            { label: 'Invitación & Identidad', icon: 'pi pi-fw pi-envelope', to: '/clinical/invitations' }
        ]
    }
]);
</script>

<template>
    <ul class="layout-menu">
        <template v-for="(item, i) in model" :key="item">
            <app-menu-item v-if="!item.separator" :item="item" :index="i"></app-menu-item>
            <li v-if="item.separator" class="menu-separator"></li>
        </template>
    </ul>
</template>

<style lang="scss" scoped></style>
