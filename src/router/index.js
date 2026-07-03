import AppLayout from '@/layout/AppLayout.vue';
import { createRouter, createWebHistory } from 'vue-router';

const router = createRouter({
    history: createWebHistory(),
    routes: [
        {
            path: '/',
            component: AppLayout,
            children: [
                {
                    path: '/',
                    name: 'dashboard',
                    component: () => import('@/views/Dashboard.vue')
                },
                {
                    path: '/admin/clinics',
                    name: 'clinic-management',
                    component: () => import('@/views/admin/ClinicManagement.vue')
                },
                {
                    path: '/admin/users',
                    name: 'user-access-management',
                    component: () => import('@/views/admin/UserAccessManagement.vue')
                },
                {
                    path: '/clinical/patients',
                    name: 'patients',
                    component: () => import('@/views/clinical/PatientManagement.vue')
                },
                {
                    path: '/clinical/records',
                    name: 'records',
                    component: () => import('@/views/clinical/MedicalRecords.vue')
                },
                {
                    path: '/clinical/invitations',
                    name: 'invitations',
                    component: () => import('@/views/clinical/UserInvites.vue')
                },
                {
                    path: '/clinical/invitations/send',
                    name: 'send-invitation',
                    component: () => import('@/views/clinical/SendInvitation.vue')
                },
                {
                    path: '/clinical/invitations/staff',
                    name: 'clinic-staff',
                    component: () => import('@/views/clinical/ClinicStaff.vue')
                },
                {
                    path: '/clinical/invitations/smtp',
                    name: 'smtp-config',
                    component: () => import('@/views/clinical/SmtpConfig.vue')
                },
                {
                    path: '/clinical/invitations/visual',
                    name: 'visual-identity',
                    component: () => import('@/views/clinical/VisualIdentity.vue')
                },
                {
                    path: '/clinical/schedules',
                    name: 'schedules',
                    component: () => import('@/views/clinical/StaffSchedules.vue')
                },
                {
                    path: '/clinical/appointments',
                    name: 'appointments',
                    component: () => import('@/views/clinical/ClinicAppointments.vue')
                },
                {
                    path: '/uikit/formlayout',
                    name: 'formlayout',
                    component: () => import('@/views/uikit/FormLayout.vue')
                },
                {
                    path: '/uikit/input',
                    name: 'input',
                    component: () => import('@/views/uikit/InputDoc.vue')
                },
                {
                    path: '/uikit/button',
                    name: 'button',
                    component: () => import('@/views/uikit/ButtonDoc.vue')
                },
                {
                    path: '/uikit/table',
                    name: 'table',
                    component: () => import('@/views/uikit/TableDoc.vue')
                },
                {
                    path: '/uikit/list',
                    name: 'list',
                    component: () => import('@/views/uikit/ListDoc.vue')
                },
                {
                    path: '/uikit/tree',
                    name: 'tree',
                    component: () => import('@/views/uikit/TreeDoc.vue')
                },
                {
                    path: '/uikit/panel',
                    name: 'panel',
                    component: () => import('@/views/uikit/PanelsDoc.vue')
                },
                {
                    path: '/uikit/overlay',
                    name: 'overlay',
                    component: () => import('@/views/uikit/OverlayDoc.vue')
                },
                {
                    path: '/uikit/media',
                    name: 'media',
                    component: () => import('@/views/uikit/MediaDoc.vue')
                },
                {
                    path: '/uikit/message',
                    name: 'message',
                    component: () => import('@/views/uikit/MessagesDoc.vue')
                },
                {
                    path: '/uikit/file',
                    name: 'file',
                    component: () => import('@/views/uikit/FileDoc.vue')
                },
                {
                    path: '/uikit/menu',
                    name: 'menu',
                    component: () => import('@/views/uikit/MenuDoc.vue')
                },
                {
                    path: '/uikit/charts',
                    name: 'charts',
                    component: () => import('@/views/uikit/ChartDoc.vue')
                },
                {
                    path: '/uikit/misc',
                    name: 'misc',
                    component: () => import('@/views/uikit/MiscDoc.vue')
                },
                {
                    path: '/uikit/timeline',
                    name: 'timeline',
                    component: () => import('@/views/uikit/TimelineDoc.vue')
                },
                {
                    path: '/blocks/free',
                    name: 'blocks',
                    meta: {
                        breadcrumb: ['Prime Blocks', 'Free Blocks']
                    },
                    component: () => import('@/views/utilities/Blocks.vue')
                },
                {
                    path: '/pages/empty',
                    name: 'empty',
                    component: () => import('@/views/pages/Empty.vue')
                },
                {
                    path: '/pages/crud',
                    name: 'crud',
                    component: () => import('@/views/pages/Crud.vue')
                },
                {
                    path: '/start/documentation',
                    name: 'documentation',
                    component: () => import('@/views/pages/Documentation.vue')
                }
            ]
        },
        {
            path: '/select-clinic',
            name: 'select-clinic',
            component: () => import('@/views/pages/auth/SelectClinic.vue')
        },
        {
            path: '/landing',
            name: 'landing',
            component: () => import('@/views/pages/Landing.vue') // Sakai original is lowercase/uppercase, we use landing.vue or Landing.vue depending on filesystem, let's keep lowercase or uppercase
        },
        {
            path: '/pages/notfound',
            name: 'notfound',
            component: () => import('@/views/pages/NotFound.vue')
        },
        {
            path: '/auth/login',
            name: 'login',
            component: () => import('@/views/pages/auth/Login.vue')
        },
        {
            path: '/auth/access',
            name: 'accessDenied',
            component: () => import('@/views/pages/auth/Access.vue')
        },
        {
            path: '/auth/error',
            name: 'error',
            component: () => import('@/views/pages/auth/Error.vue')
        },
        {
            path: '/booking/:clinicId',
            name: 'public-booking',
            component: () => import('@/views/clinical/PublicBooking.vue')
        }
    ]
});

// Guards de navegación
router.beforeEach((to, from, next) => {
    const publicPages = ['/auth/login', '/auth/access', '/auth/error', '/landing'];

    // Permitir acceso público a login, error, landing y al agendamiento público /booking/:clinicId
    const isPublic = publicPages.includes(to.path) || to.path.startsWith('/booking/');
    const authRequired = !isPublic;

    const token = localStorage.getItem('salud_token');
    const demoMode = localStorage.getItem('salud_demo_mode') === 'true';
    const loggedIn = !!token || demoMode;

    if (authRequired && !loggedIn) {
        return next('/auth/login');
    }

    if (loggedIn) {
        if (to.path === '/auth/login') {
            return next('/');
        }

        // Si está logueado pero no tiene clínica seleccionada y no es ruta pública, forzar selección
        const activeTenant = localStorage.getItem('salud_active_tenant');
        if (!activeTenant && to.path !== '/select-clinic' && !isPublic) {
            return next('/select-clinic');
        }
    }

    next();
});

export default router;
