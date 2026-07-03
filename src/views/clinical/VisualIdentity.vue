<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useToast } from 'primevue/usetoast';
import { getActiveTenant } from '@/service/api';

const router = useRouter();
const toast = useToast();
const activeTenant = ref(getActiveTenant());
const clinicId = activeTenant.value ? activeTenant.value.id : 'demo';

const logoClinic = ref('');
const logoEps = ref('');

const loadLogos = () => {
    logoClinic.value = localStorage.getItem(`salud_logo_clinic_${clinicId}`) || '';
    logoEps.value = localStorage.getItem(`salud_logo_eps_${clinicId}`) || '';
};

const onLogoClinicUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
        if (file.size > 512000) {
            toast.add({ severity: 'error', summary: 'Imagen muy grande', detail: 'El tamaño máximo permitido es 500KB.', life: 3000 });
            return;
        }
        const reader = new FileReader();
        reader.onload = (e) => {
            logoClinic.value = e.target.result;
        };
        reader.readAsDataURL(file);
    }
};

const onLogoEpsUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
        if (file.size > 512000) {
            toast.add({ severity: 'error', summary: 'Imagen muy grande', detail: 'El tamaño máximo permitido es 500KB.', life: 3000 });
            return;
        }
        const reader = new FileReader();
        reader.onload = (e) => {
            logoEps.value = e.target.result;
        };
        reader.readAsDataURL(file);
    }
};

const saveLogos = () => {
    localStorage.setItem(`salud_logo_clinic_${clinicId}`, logoClinic.value);
    localStorage.setItem(`salud_logo_eps_${clinicId}`, logoEps.value);
    toast.add({
        severity: 'success',
        summary: 'Identidad Visual Guardada',
        detail: 'Los logos de la Sede y de la EPS se han actualizado correctamente.',
        life: 3000
    });
    setTimeout(() => {
        router.push('/clinical/invitations');
    }, 1000);
};

const removeLogoClinic = () => {
    logoClinic.value = '';
};

const removeLogoEps = () => {
    logoEps.value = '';
};

onMounted(() => {
    loadLogos();
});
</script>

<template>
    <Toast />

    <div class="grid grid-cols-12 gap-6">
        <!-- Back and Header -->
        <div class="col-span-12 flex items-center gap-3 mb-2">
            <Button icon="pi pi-arrow-left" class="p-button-outlined p-button-secondary rounded-xl text-slate-600 border-slate-300" @click="router.push('/clinical/invitations')" />
            <div>
                <h3 class="text-lg font-extrabold text-slate-800 m-0">Personalizar Identidad Visual (Logos)</h3>
                <p class="text-xs text-slate-450 mt-0.5">Establezca los logos que aparecerán en los encabezados de las historias clínicas impresas para: {{ activeTenant ? activeTenant.name : 'Sede Demo' }}</p>
            </div>
        </div>

        <div class="col-span-12">
            <div class="max-w-3xl bg-white border border-slate-200 p-6 sm:p-8 rounded-3xl shadow-sm space-y-6">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <!-- Sede Logo Card -->
                    <div class="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
                        <div>
                            <h5 class="font-bold text-slate-800 text-xs uppercase tracking-wider mb-2">Logo de la Sede / Clínica</h5>
                            <p class="text-[11px] text-slate-400 mb-4">Recomendado: Formato PNG, fondo transparente o blanco. Tamaño máx. 500kb.</p>
                            
                            <div class="flex items-center justify-center border-2 border-dashed border-slate-300 rounded-xl p-4 bg-white h-40 relative overflow-hidden group">
                                <div v-if="logoClinic" class="flex flex-col items-center justify-center w-full h-full">
                                    <img :src="logoClinic" class="max-h-full max-w-full object-contain" alt="Vista previa Logo Clínica" />
                                    <button @click="removeLogoClinic" type="button" class="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 w-6 h-6 flex items-center justify-center hover:bg-red-650 transition-colors" title="Eliminar Logo">
                                        <i class="pi pi-times text-xs"></i>
                                    </button>
                                </div>
                                <div v-else class="text-center">
                                    <i class="pi pi-image text-slate-300 text-3xl mb-2"></i>
                                    <p class="text-xs text-slate-500">Ningún archivo seleccionado</p>
                                </div>
                            </div>
                        </div>
                        
                        <div class="mt-4">
                            <label class="block w-full text-center bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors">
                                <i class="pi pi-upload mr-1.5 text-xs"></i> Seleccionar Imagen
                                <input type="file" accept="image/*" class="hidden" @change="onLogoClinicUpload" />
                            </label>
                        </div>
                    </div>

                    <!-- EPS Logo Card -->
                    <div class="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
                        <div>
                            <h5 class="font-bold text-slate-800 text-xs uppercase tracking-wider mb-2">Logo de la EPS</h5>
                            <p class="text-[11px] text-slate-400 mb-4">Recomendado: Formato PNG, fondo transparente o blanco. Tamaño máx. 500kb.</p>
                            
                            <div class="flex items-center justify-center border-2 border-dashed border-slate-300 rounded-xl p-4 bg-white h-40 relative overflow-hidden group">
                                <div v-if="logoEps" class="flex flex-col items-center justify-center w-full h-full">
                                    <img :src="logoEps" class="max-h-full max-w-full object-contain" alt="Vista previa Logo EPS" />
                                    <button @click="removeLogoEps" type="button" class="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 w-6 h-6 flex items-center justify-center hover:bg-red-650 transition-colors" title="Eliminar Logo">
                                        <i class="pi pi-times text-xs"></i>
                                    </button>
                                </div>
                                <div v-else class="text-center">
                                    <i class="pi pi-image text-slate-350 text-3xl mb-2"></i>
                                    <p class="text-xs text-slate-500">Ningún archivo seleccionado</p>
                                </div>
                            </div>
                        </div>
                        
                        <div class="mt-4">
                            <label class="block w-full text-center bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors">
                                <i class="pi pi-upload mr-1.5 text-xs"></i> Seleccionar Imagen
                                <input type="file" accept="image/*" class="hidden" @change="onLogoEpsUpload" />
                            </label>
                        </div>
                    </div>
                </div>

                <div class="flex justify-end pt-3 gap-3">
                    <Button label="Cancelar" icon="pi pi-times" class="p-button-text p-button-secondary text-slate-500 hover:text-slate-700 text-xs" @click="router.push('/clinical/invitations')" />
                    <Button @click="saveLogos" type="button" label="Guardar Identidad Visual" icon="pi pi-check" class="p-button bg-blue-600 hover:bg-blue-700 border-blue-600 text-white font-semibold px-5 rounded-xl shadow-sm text-xs" />
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.text-slate-450 {
    color: #64748b;
}
</style>
