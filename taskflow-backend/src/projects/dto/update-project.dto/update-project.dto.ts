
import { IsIn, IsNotEmpty, IsString } from 'class-validator';

export class UpdateProjectDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsIn(['En cours', 'Terminé', 'En attente'])
  status: string;
}

