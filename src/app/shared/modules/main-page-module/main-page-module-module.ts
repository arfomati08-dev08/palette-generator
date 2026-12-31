import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms'; // 👈 Añade FormsModule para que funcione el buscador [(ngModel)]
import { MainComponent } from '../../../views/main-component/main-component';

@NgModule({
  declarations: [MainComponent], // 👈 Mueve MainComponent AQUÍ
  imports: [CommonModule, FormsModule], // 👈 Solo módulos en imports
  exports: [MainComponent], // 👈 Lo exportas para que AppModule pueda usarlo
})
export class MainPageModuleModule {}
