
import { IsNotEmpty, IsString, IsIn } from 'class-validator';

export class CreateProjectDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsIn(['En cours', 'Terminé', 'En attente'])
  status: string;
}
