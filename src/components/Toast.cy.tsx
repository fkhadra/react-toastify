import React from 'react';
import { DraggableDirection, ToastProps } from '../types';
import { cssTransition, Default } from '../utils';
import { Toast } from './Toast';
import { defaultProps } from './ToastContainer';

const REQUIRED_PROPS = {
  ...defaultProps,
  isIn: true,
  autoClose: false,
  closeToast: () => {},
  type: 'default',
  toastId: 'id',
  key: 'key',
  collapseAll: () => {}
} as ToastProps;

const cssClasses = {
  rtl: `.${Default.CSS_NAMESPACE}__toast--rtl`,
  closeOnClick: `.${Default.CSS_NAMESPACE}__toast--close-on-click`,
  progressBar: `.${Default.CSS_NAMESPACE}__progress-bar`,
  progressBarController: `.${Default.CSS_NAMESPACE}__progress-bar--controlled`,
  closeButton: `.${Default.CSS_NAMESPACE}__close-button`,
  container: `.${Default.CSS_NAMESPACE}__toast-container`
};

const progressBar = {
  isRunning: () => {
    cy.wait(100);
    cy.findByRole('progressbar').should('have.attr', 'style').and('include', 'animation-play-state: running');
  },
  isPaused: () => {
    cy.wait(100);
    cy.findByRole('progressbar')
      .should('have.attr', 'style')
      .and('include', 'animation-play-state: paused')
      .as('pause progress bar');
  },
  isControlled: (progress: number) => {
    cy.wait(100);
    cy.get(cssClasses.progressBarController).should('exist');
    cy.findByRole('progressbar').should('have.attr', 'style').and('include', `scaleX(${progress})`);
  }
};

describe('Toast', () => {
  for (const { name, className } of [
    {
      name: 'string',
      className: 'container-class'
    },
    {
      name: 'function',
      className: () => 'container-class'
    }
  ]) {
    it(`merge container when using ${name}`, () => {
      cy.mount(
        <Toast {...REQUIRED_PROPS} className={className}>
          FooBar
        </Toast>
      );

      cy.get('.container-class').should('exist');
    });
  }

  it('support rtl', () => {
    cy.mount(
      <Toast {...REQUIRED_PROPS} rtl>
        FooBar
      </Toast>
    );

    cy.get(cssClasses.rtl).should('have.css', 'direction', 'rtl');
  });

  describe('closeOnClick', () => {
    it('call closeToast when enabled', () => {
      const closeToast = cy.stub().as('closeToast');

      cy.mount(
        <Toast {...REQUIRED_PROPS} closeOnClick closeToast={closeToast}>
          FooBar
        </Toast>
      );

      cy.findByRole('alert').click();
      cy.get('@closeToast').should('have.been.called');
    });

    it('does not call closeToast when disabled', () => {
      const closeToast = cy.stub().as('closeToast');

      cy.mount(
        <Toast {...REQUIRED_PROPS} closeOnClick={false} closeToast={closeToast}>
          FooBar
        </Toast>
      );

      cy.findByRole('alert').click();
      cy.get('@closeToast').should('not.have.been.called');
    });
  });

  describe('autoClose', () => {
    it('does not render progress bar when false', () => {
      cy.mount(
        <Toast {...REQUIRED_PROPS} autoClose={false}>
          FooBar
        </Toast>
      );

      cy.findByRole('progressbar').should('not.exist');
    });

    it('resume and pause progress bar', () => {
      cy.mount(
        <Toast {...REQUIRED_PROPS} autoClose={5000}>
          hello
        </Toast>
      );

      cy.resolveEntranceAnimation();

      cy.findByRole('alert').should('be.visible').trigger('mouseover');
      progressBar.isPaused();

      cy.findByRole('alert').trigger('mouseout');
      progressBar.isRunning();

      cy.findByRole('alert').trigger('mouseover');
      progressBar.isPaused();
    });
  });

  it('does not render close button when closeButton is false', () => {
    cy.mount(
      <Toast {...REQUIRED_PROPS} closeButton={false}>
        FooBar
      </Toast>
    );

    cy.findByLabelText('close').should('not.exist');
  });

  it('resume and pause progress bar when pauseOnFocusLoss is enabled', () => {
    cy.mount(
      <Toast {...REQUIRED_PROPS} autoClose={5000} pauseOnFocusLoss>
        hello
      </Toast>
    );

    cy.resolveEntranceAnimation();
    progressBar.isRunning();

    cy.window().blur();
    progressBar.isPaused();

    cy.window().focus();
    progressBar.isRunning();
  });

  for (const pauseOnFocusLoss of [true, false]) {
    it(`honors pauseOnFocusLoss=${pauseOnFocusLoss} when the entrance completes after blur`, () => {
      const transition = cssTransition({ enter: 'test-enter', exit: 'test-exit' });
      cy.mount(
        <Toast {...REQUIRED_PROPS} transition={transition} autoClose={5000} pauseOnFocusLoss={pauseOnFocusLoss}>
          hello
        </Toast>
      );

      cy.findByRole('alert')
        .should('have.class', 'test-enter')
        .then(([element]) => {
          element.ownerDocument.defaultView!.dispatchEvent(new Event('blur'));
          element.dispatchEvent(new Event('animationend'));
        });
      cy.findByRole('alert').should('not.have.class', 'test-enter');

      if (pauseOnFocusLoss) {
        progressBar.isPaused();
        cy.findByRole('alert').then(([element]) => {
          element.ownerDocument.defaultView!.dispatchEvent(new Event('focus'));
        });
      }
      progressBar.isRunning();
    });
  }

  it('does not pause progress bar when pauseOnHover is disabled', () => {
    cy.mount(
      <Toast {...REQUIRED_PROPS} autoClose={5000} pauseOnHover={false}>
        hello
      </Toast>
    );

    cy.resolveEntranceAnimation();

    cy.findByRole('alert').trigger('mouseover');
    progressBar.isRunning();
  });

  it('pauses progress bar on mouse pointerup released over the toast', () => {
    cy.mount(
      <Toast {...REQUIRED_PROPS} autoClose={5000} pauseOnHover>
        hello
      </Toast>
    );

    cy.resolveEntranceAnimation();
    progressBar.isRunning();

    cy.findByRole('alert').then($el => {
      const rect = $el[0].getBoundingClientRect();
      cy.wrap($el).trigger('pointerup', {
        pointerType: 'mouse',
        clientX: rect.left + rect.width / 2,
        clientY: rect.top + rect.height / 2
      });
    });
    progressBar.isPaused();
  });

  it('does not pause progress bar on touch pointerup (hover has no meaning for touch)', () => {
    cy.mount(
      <Toast {...REQUIRED_PROPS} autoClose={5000} pauseOnHover>
        hello
      </Toast>
    );

    cy.resolveEntranceAnimation();
    progressBar.isRunning();

    cy.findByRole('alert').then($el => {
      const rect = $el[0].getBoundingClientRect();
      cy.wrap($el).trigger('pointerup', {
        pointerType: 'touch',
        clientX: rect.left + rect.width / 2,
        clientY: rect.top + rect.height / 2
      });
    });
    progressBar.isRunning();
  });

  describe('controller progress bar', () => {
    it('set the correct progress value bar disregarding autoClose value', () => {
      cy.mount(
        <Toast {...REQUIRED_PROPS} progress={0.3} autoClose={false}>
          hello
        </Toast>
      );

      cy.resolveEntranceAnimation();

      progressBar.isControlled(0.3);

      cy.mount(
        <Toast {...REQUIRED_PROPS} progress={0.3} autoClose={5000}>
          hello
        </Toast>
      );

      cy.resolveEntranceAnimation();

      progressBar.isControlled(0.3);
    });

    it('call closeToast when progress value is >= 1', () => {
      const closeToast = cy.stub().as('closeToast');
      cy.mount(
        <Toast {...REQUIRED_PROPS} progress={1.1} closeToast={closeToast}>
          hello
        </Toast>
      );

      cy.findByRole('progressbar').trigger('transitionend');
      cy.get('@closeToast').should('have.been.called');
    });
  });

  it('call closeToast when autoClose duration exceeded', () => {
    const closeToast = cy.stub().as('closeToast');
    cy.mount(
      <Toast {...REQUIRED_PROPS} autoClose={200} closeToast={closeToast} pauseOnFocusLoss={false}>
        hello
      </Toast>
    );

    cy.get('@closeToast').should('have.been.called');
  });

  it('attach specified attributes: role, id, etc...', () => {
    const style: React.CSSProperties = {
      background: 'purple'
    };

    cy.mount(
      <Toast {...REQUIRED_PROPS} role="status" toastId="foo" style={style}>
        hello
      </Toast>
    );

    cy.resolveEntranceAnimation();

    cy.findByRole('status').should('exist');
    cy.get('#foo').should('exist');

    cy.findByRole('status').should('have.attr', 'style').and('include', 'background: purple');
  });

  for (const { type, value } of [
    {
      type: 'string',
      value: 'hello'
    },
    {
      type: 'react element',
      value: <div>hello</div>
    },
    {
      type: 'function',
      value: () => <div>hello</div>
    }
  ]) {
    it(`render ${type}`, () => {
      cy.mount(<Toast {...REQUIRED_PROPS}>{value}</Toast>);

      cy.findByText('hello').should('exist');
    });
  }

  it('override default closeButton', () => {
    cy.mount(
      <Toast {...REQUIRED_PROPS} closeButton={<span>💩</span>}>
        hello
      </Toast>
    );
    cy.resolveEntranceAnimation();

    cy.findByText('💩').should('exist');
  });

  it('fallback to default closeButton', () => {
    cy.mount(
      <Toast {...REQUIRED_PROPS} closeButton={true}>
        hello
      </Toast>
    );
    cy.resolveEntranceAnimation();

    cy.findByLabelText('close').should('exist');
  });

  describe('Drag event', () => {
    beforeEach(() => {
      cy.viewport('macbook-16');
    });

    for (const { axis, delta } of [
      { axis: 'x', delta: { deltaX: -300 } },
      { axis: 'y', delta: { deltaY: 300 } }
    ]) {
      it(`close toast when dragging on ${axis}-axis`, () => {
        cy.mount(
          <div style={{ width: '300px', position: 'fixed', right: 0 }}>
            <Toast
              {...REQUIRED_PROPS}
              autoClose={5000}
              draggable
              draggableDirection={axis as DraggableDirection}
              closeToast={cy.stub().as('closeToast')}
            >
              hello
            </Toast>
          </div>
        );

        cy.resolveEntranceAnimation();

        cy.findByRole('alert').move(delta);
        cy.get('@closeToast').should('have.been.called');
      });
    }

    for (const { axis, delta } of [
      { axis: 'x', delta: { deltaX: -100 } },
      { axis: 'y', delta: { deltaY: 40 } }
    ]) {
      it(`does not close toast when dragging on ${axis}-axis`, () => {
        cy.mount(
          <div style={{ width: '300px', position: 'fixed', right: 0 }}>
            <Toast
              {...REQUIRED_PROPS}
              autoClose={5000}
              draggable
              draggableDirection={axis as DraggableDirection}
              closeToast={cy.stub().as('closeToast')}
            >
              hello
            </Toast>
          </div>
        );

        cy.resolveEntranceAnimation();

        cy.findByRole('alert').move(delta);
        cy.get('@closeToast').should('not.have.been.called');
      });
    }
  });

  describe('auto theme', () => {
    const emulateColorScheme = (value: string) =>
      Cypress.automation('remote:debugger:protocol', {
        command: 'Emulation.setEmulatedMedia',
        params: { features: [{ name: 'prefers-color-scheme', value }] }
      });

    afterEach(() => {
      emulateColorScheme('');
    });

    for (const { scheme, background } of [
      { scheme: 'light', background: 'rgb(255, 255, 255)' },
      { scheme: 'dark', background: 'rgb(18, 18, 18)' }
    ]) {
      it(`follow ${scheme} color scheme preference`, () => {
        emulateColorScheme(scheme);
        cy.mount(
          <Toast {...REQUIRED_PROPS} theme="auto">
            hello
          </Toast>
        );

        cy.findByRole('alert').should('have.css', 'background-color', background);
      });
    }
  });
});
