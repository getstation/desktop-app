import * as React from 'react';
import injectSheet from '../../ui/injectSheet';
import { Provider } from '../types';
import { ProvidersForm } from '../providers';
import { AddPasswordManagerAction, ConfigurationStep } from '../duck';

export interface Classes {
}

export interface Props {
  classes?: Classes,
  provider: Provider,
  configurationProcess: AddPasswordManagerAction,
  onConnect: (provider: Provider, payload: object) => any,
  onCancel?: (provider: Provider) => any,
}

export interface OverridableProps {
}

const styles = () => ({
});

@injectSheet(styles)
export default class ConfigurePasswordManager extends React.PureComponent<Props & OverridableProps, {}> {
  render() {
    const {
      provider,
      configurationProcess,
      onConnect,
      onCancel,
    } = this.props;

    const ProviderForm = (ProvidersForm as Record<string, any>)[provider.id];
    const error = configurationProcess.step === ConfigurationStep.Error ? configurationProcess.payload : null;

    return (
      <ProviderForm
        configurationProcess={configurationProcess}
        onConnect={onConnect}
        onCancel={onCancel}
        error={error}
      />
    );
  }
}
